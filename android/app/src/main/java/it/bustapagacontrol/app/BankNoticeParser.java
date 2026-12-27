package it.bustapagacontrol.app;

import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Only returns short, classified evidence; never stores or returns full notification text. */
final class BankNoticeParser {
    static final String FINECO="com.fineco.it", POSTE="com.posteitaliane.spim";
    private static final Pattern AUTH=Pattern.compile("\\b(otp|pin|password|mobile code|codice(?: di)? (?:sicurezza|autorizzazione|accesso|verifica|dispositivo)|autentica|autenticazione|accesso)\\b", Pattern.CASE_INSENSITIVE|Pattern.UNICODE_CASE);
    private static final Pattern NEG=Pattern.compile("\\b(annullat[oa]|rifiutat[oa]|respint[oa]|stornat[oa]|non\\s+(?:eseguit[oa]|accreditat[oa]|addebitat[oa])|in lavorazione|da autorizzare|programmato|richiesta)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern AMOUNT=Pattern.compile("\\bimporto(?:\\s+(?:del bonifico|bonifico|accreditato|addebitato))?\\s*[:=]?\\s*(?:EUR\\s*|€\\s*)?([0-9]+(?:[ .][0-9]{3})*(?:[,.][0-9]{2})?)(?!\\d)(?![,.]\\d)",Pattern.CASE_INSENSITIVE);
    private static final Pattern DATE=Pattern.compile("\\b(?:\\d{2}/\\d{2}/20\\d{2}|20\\d{2}-\\d{2}-\\d{2})\\b");
    private static final Pattern CAUSE=Pattern.compile("\\bBPC-[A-Z0-9]{4,8}\\b",Pattern.CASE_INSENSITIVE);
    static String source(String pkg){return FINECO.equals(pkg)?"fineco":POSTE.equals(pkg)?"poste":null;}
    static String parse(String pkg,String raw){
        String source=source(pkg);if(source==null||raw==null||raw.length()>8000||AUTH.matcher(raw).find()||NEG.matcher(raw).find())return null;
        String t=raw.toLowerCase(Locale.ITALIAN);
        boolean sent=source.equals("fineco")&&(t.contains("bonifico eseguito")||t.contains("bonifico addebitato")||t.contains("addebito bonifico"))&&!t.contains("accredito")&&!t.contains("bonifico ricevuto")&&!t.contains("stipendio");
        boolean credit=source.equals("poste")&&t.contains("libretto")&&(t.contains("accredito")||t.contains("accreditato")||t.contains("bonifico ricevuto")||t.contains("bonifico in entrata"));
        if(!sent&&!credit)return null;
        Matcher a=AMOUNT.matcher(raw);String amount=null;while(a.find()){if(amount!=null&&!amount.equals(a.group(1)))return null;amount=a.group(1);}
        if(amount==null)return null;
        StringBuilder safe=new StringBuilder(sent?"Bonifico eseguito. ":"Bonifico ricevuto sul Libretto Smart. ").append("Importo: ").append(amount).append(" EUR.");
        Matcher d=DATE.matcher(raw);String date=null;boolean ambiguous=false;while(d.find()){if(date!=null&&!date.equals(d.group()))ambiguous=true;date=d.group();}
        if(!ambiguous&&date!=null)safe.append(" Data: ").append(date).append(".");
        Matcher c=CAUSE.matcher(raw);if(c.find())safe.append(" ").append(c.group().toUpperCase(Locale.ROOT));
        return safe.toString();
    }
}
