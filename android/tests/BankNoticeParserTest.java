package it.bustapagacontrol.app;
public class BankNoticeParserTest {
    private static void require(boolean value){if(!value)throw new AssertionError();}
    public static void main(String[] args){
        require(BankNoticeParser.parse("untrusted.app","Bonifico eseguito. Importo: 230,00") == null);
        require(BankNoticeParser.parse(BankNoticeParser.FINECO,"Bonifico eseguito. Importo: 230,00. OTP 123456") == null);
        require(BankNoticeParser.parse(BankNoticeParser.FINECO,"Bonifico non eseguito. Importo: 230,00") == null);
        require(BankNoticeParser.parse(BankNoticeParser.FINECO,"Bonifico ricevuto. Importo: 230,00") == null);
        require(BankNoticeParser.parse(BankNoticeParser.POSTE,"Bonifico ricevuto. Importo: 230,00") == null);
        require(BankNoticeParser.parse(BankNoticeParser.POSTE,"Bonifico ricevuto sul Libretto Smart. Importo: 230,00. Data 27/12/2026").contains("230,00"));
        require(!BankNoticeParser.parse(BankNoticeParser.FINECO,"Bonifico eseguito. Importo: 230,00. Data 27/12/2026. Nome DI TEST TRN XYZ123456").contains("XYZ123456"));
        System.out.println("PASS: native notification allowlist, OTP filtering, conservative status, minimal payload");
    }
}
