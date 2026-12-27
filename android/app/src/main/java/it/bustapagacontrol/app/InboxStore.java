package it.bustapagacontrol.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import org.json.JSONArray;
import org.json.JSONObject;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Keystore-encrypted, bounded local queue; no network and no raw text. */
final class InboxStore {
    private static final String KEY="bpc-notification-key-v1", PREF="bpc-local-notices";
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences(PREF,Context.MODE_PRIVATE);}
    static boolean enabled(Context c){return prefs(c).getBoolean("optin",false);}
    static void enable(Context c,boolean v){prefs(c).edit().putBoolean("optin",v).apply();}
    static synchronized void clear(Context c){prefs(c).edit().remove("cipher").remove("iv").apply();}
    private static SecretKey key() throws Exception {
        KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
        if(ks.containsAlias(KEY))return (SecretKey)ks.getKey(KEY,null);
        KeyGenerator kg=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
        kg.init(new KeyGenParameterSpec.Builder(KEY,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).build());
        return kg.generateKey();
    }
    static synchronized JSONArray read(Context c) throws Exception {
        String data=prefs(c).getString("cipher",null),iv=prefs(c).getString("iv",null);if(data==null||iv==null)return new JSONArray();
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,Base64.decode(iv,Base64.NO_WRAP)));
        return new JSONArray(new String(cipher.doFinal(Base64.decode(data,Base64.NO_WRAP)),StandardCharsets.UTF_8));
    }
    static synchronized void add(Context c,String source,String text,long time) {
        if(!enabled(c))return;
        try{
            JSONArray old=read(c),next=new JSONArray();
            for(int i=0;i<old.length();i++){JSONObject n=old.optJSONObject(i);if(n!=null&&source.equals(n.optString("source"))&&text.equals(n.optString("text")))return;}
            for(int i=Math.max(0,old.length()-79);i<old.length();i++)next.put(old.get(i));
            next.put(new JSONObject().put("source",source).put("text",text).put("time",time));
            Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.ENCRYPT_MODE,key());
            byte[] encrypted=cipher.doFinal(next.toString().getBytes(StandardCharsets.UTF_8));
            prefs(c).edit().putString("iv",Base64.encodeToString(cipher.getIV(),Base64.NO_WRAP)).putString("cipher",Base64.encodeToString(encrypted,Base64.NO_WRAP)).apply();
        }catch(Exception ignored){/* Never log sensitive values. */}
    }
}
