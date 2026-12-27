package it.bustapagacontrol.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.KeyguardManager;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.graphics.Color;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.net.Uri;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.EditText;
import android.widget.Toast;
import androidx.webkit.WebViewAssetLoader;
import java.io.ByteArrayInputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
    private static final String HOST="appassets.androidplatform.net", START="https://"+HOST+"/assets/index.html";
    private static final int PICK=20,SAVE=21;
    private WebView web;
    private View cover;
    private volatile boolean unlocked=false;
    private boolean authenticating=false;
    private ValueCallback<Uri[]> upload;
    private String saveData;
    private CancellationSignal authSignal;

    private boolean local(Uri u){return u!=null&&"https".equals(u.getScheme())&&HOST.equals(u.getHost())&&u.getPort()==-1&&u.getPath()!=null&&u.getPath().startsWith("/assets/");}
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        WebView.setWebContentsDebuggingEnabled(false);
        FrameLayout root=new FrameLayout(this);web=new WebView(this);root.addView(web,new FrameLayout.LayoutParams(-1,-1));
        LinearLayout lock=new LinearLayout(this);lock.setOrientation(LinearLayout.VERTICAL);lock.setGravity(Gravity.CENTER);lock.setPadding(32,32,32,32);lock.setBackgroundColor(Color.rgb(6,20,38));
        TextView title=new TextView(this);title.setText("BustaPaga Control");title.setTextColor(Color.WHITE);title.setTextSize(25);lock.addView(title);
        TextView desc=new TextView(this);desc.setText("Archivio privato · sblocca con il dispositivo");desc.setTextColor(Color.LTGRAY);lock.addView(desc);
        Button button=new Button(this);button.setText("Sblocca");button.setOnClickListener(v->authenticate());lock.addView(button);cover=lock;root.addView(lock,new FrameLayout.LayoutParams(-1,-1));setContentView(root);
        web.getSettings().setJavaScriptEnabled(true);web.getSettings().setDomStorageEnabled(true);web.getSettings().setAllowFileAccess(false);web.getSettings().setAllowContentAccess(true);web.getSettings().setBlockNetworkLoads(true);web.getSettings().setSupportMultipleWindows(false);
        web.getSettings().setMixedContentMode(android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        WebViewAssetLoader loader=new WebViewAssetLoader.Builder().addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
                if(local(req.getUrl())){WebResourceResponse a=loader.shouldInterceptRequest(req.getUrl());if(a!=null){String path=req.getUrl().getPath();if(path!=null&&path.endsWith(".mjs"))a.setMimeType("text/javascript");return a;}}
                return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",null,new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){if(local(r.getUrl()))return !unlocked;if(r.isForMainFrame()&&unlocked&&"https".equals(r.getUrl().getScheme()))openExternal(r.getUrl());return true;}
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
                if(!unlocked)return false;if(upload!=null)upload.onReceiveValue(null);upload=cb;
                try{Intent chooser=new Intent(Intent.ACTION_OPEN_DOCUMENT);chooser.addCategory(Intent.CATEGORY_OPENABLE);chooser.setType("*/*");chooser.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);startActivityForResult(chooser,PICK);return true;}catch(Exception e){upload=null;cb.onReceiveValue(null);return true;}
            }
            @Override public boolean onJsAlert(WebView v,String url,String msg,JsResult result){if(!unlocked){result.cancel();return true;}new AlertDialog.Builder(MainActivity.this).setMessage(msg).setPositiveButton("OK",(d,w)->result.confirm()).setOnCancelListener(d->result.cancel()).show();return true;}
            @Override public boolean onJsConfirm(WebView v,String url,String msg,JsResult result){if(!unlocked){result.cancel();return true;}new AlertDialog.Builder(MainActivity.this).setMessage(msg).setPositiveButton("Conferma",(d,w)->result.confirm()).setNegativeButton("Annulla",(d,w)->result.cancel()).setOnCancelListener(d->result.cancel()).show();return true;}
            @Override public boolean onJsPrompt(WebView v,String url,String message,String defaultValue,JsPromptResult result){if(!unlocked){result.cancel();return true;}EditText input=new EditText(MainActivity.this);input.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD);new AlertDialog.Builder(MainActivity.this).setMessage(message).setView(input).setPositiveButton("OK",(d,w)->result.confirm(input.getText().toString())).setNegativeButton("Annulla",(d,w)->result.cancel()).setOnCancelListener(d->result.cancel()).show();return true;}
        });
        web.addJavascriptInterface(new Bridge(),"BpcAndroid");
        web.loadUrl(START);
    }
    @Override public void onResume(){super.onResume();if(!unlocked&&!authenticating&&cover!=null)cover.post(this::authenticate);}
    @Override public void onStop(){super.onStop();unlocked=false;if(cover!=null)cover.setVisibility(View.VISIBLE);if(web!=null)web.setVisibility(View.INVISIBLE);}
    private void authenticate(){
        if(unlocked||authenticating||isFinishing())return;
        KeyguardManager km=getSystemService(KeyguardManager.class);
        if(km==null||!km.isDeviceSecure()){Toast.makeText(this,"Configura prima un blocco schermo sicuro nelle impostazioni Android.",Toast.LENGTH_LONG).show();return;}
        authenticating=true;authSignal=new CancellationSignal();
        BiometricPrompt prompt=new BiometricPrompt.Builder(this).setTitle("Sblocca BustaPaga Control").setSubtitle("Usa biometria o blocco schermo").setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG|BiometricManager.Authenticators.DEVICE_CREDENTIAL).build();
        prompt.authenticate(authSignal,getMainExecutor(),new BiometricPrompt.AuthenticationCallback(){
            @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result){authenticating=false;unlocked=true;web.setVisibility(View.VISIBLE);cover.setVisibility(View.GONE);}
            @Override public void onAuthenticationError(int code,CharSequence err){authenticating=false;unlocked=false;cover.setVisibility(View.VISIBLE);}
        });
    }
    private void openExternal(Uri u){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception e){Toast.makeText(this,"Nessun browser disponibile.",Toast.LENGTH_SHORT).show();}}
    private void openBank(String source){
        String pkg="fineco".equals(source)?BankNoticeParser.FINECO:"bancoposta".equals(source)?BankNoticeParser.POSTE:null;if(pkg==null)return;
        Intent launch=getPackageManager().getLaunchIntentForPackage(pkg);
        if(launch!=null)startActivity(launch);else openExternal(Uri.parse("fineco".equals(source)?"https://it.finecobank.com/":"https://www.poste.it/"));
    }
    private final class Bridge {
        @JavascriptInterface public String getInbox(){if(!unlocked||!InboxStore.enabled(MainActivity.this))return "[]";try{return InboxStore.read(MainActivity.this).toString();}catch(Exception e){return "[]";}}
        @JavascriptInterface public void manageNotifications(){runOnUiThread(()->{
            if(!unlocked)return;
            new AlertDialog.Builder(MainActivity.this).setTitle("Accesso facoltativo alle notifiche").setMessage("Android concede accesso generale alle notifiche. BustaPaga filtra solo le app Fineco e Poste e conserva in forma cifrata i campi minimi dei trasferimenti riconosciuti. Non conserva OTP, password o testo originale. Puoi revocare l’accesso in qualsiasi momento.")
              .setPositiveButton("Apri impostazioni",(d,w)->{InboxStore.enable(MainActivity.this,true);startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));})
              .setNegativeButton("Disattiva",(d,w)->{InboxStore.enable(MainActivity.this,false);InboxStore.clear(MainActivity.this);startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));}).setNeutralButton("Annulla",null).show();
        });}
        @JavascriptInterface public void clearInbox(){if(unlocked)InboxStore.clear(MainActivity.this);}
        @JavascriptInterface public void openBank(String source){runOnUiThread(()->{if(unlocked)MainActivity.this.openBank(source);});}
        @JavascriptInterface public void copy(String value){runOnUiThread(()->{if(!unlocked||value==null||value.length()>300)return;ClipboardManager clipboard=getSystemService(ClipboardManager.class);if(clipboard!=null){ClipData data=ClipData.newPlainText("BustaPaga Control",value);android.os.PersistableBundle extras=new android.os.PersistableBundle();extras.putBoolean("android.content.extra.IS_SENSITIVE",true);data.getDescription().setExtras(extras);clipboard.setPrimaryClip(data);}});}
        @JavascriptInterface public void saveFile(String name,String data,String mime){runOnUiThread(()->{
            if(!unlocked||name==null||!name.matches("[a-zA-Z0-9_.-]{1,120}")||data==null||data.length()>30_000_000||saveData!=null)return;
            saveData=data;Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType(mime==null?"application/octet-stream":mime.split(";")[0]);i.putExtra(Intent.EXTRA_TITLE,name);
            try{startActivityForResult(i,SAVE);}catch(Exception e){saveData=null;Toast.makeText(MainActivity.this,"Esportazione non riuscita.",Toast.LENGTH_SHORT).show();}
        });}
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request==PICK&&upload!=null){ValueCallback<Uri[]> cb=upload;upload=null;if(result==RESULT_OK&&data!=null&&data.getClipData()!=null){ClipData clips=data.getClipData();Uri[] selected=new Uri[clips.getItemCount()];for(int j=0;j<selected.length;j++)selected[j]=clips.getItemAt(j).getUri();cb.onReceiveValue(selected);}else cb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));}
        if(request==SAVE){String payload=saveData;saveData=null;if(result==RESULT_OK&&data!=null&&data.getData()!=null&&payload!=null){try(OutputStream out=getContentResolver().openOutputStream(data.getData(),"w")){if(out==null)throw new IllegalStateException();out.write(payload.getBytes(StandardCharsets.UTF_8));Toast.makeText(this,"File salvato",Toast.LENGTH_SHORT).show();}catch(Exception e){Toast.makeText(this,"File non salvato",Toast.LENGTH_LONG).show();}}}
    }
}
