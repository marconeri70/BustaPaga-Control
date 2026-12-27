package it.bustapagacontrol.app;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

public final class BankNotificationService extends NotificationListenerService {
    @Override public void onNotificationPosted(StatusBarNotification sbn) {
        if(sbn==null||!InboxStore.enabled(this))return;
        String pkg=sbn.getPackageName(),source=BankNoticeParser.source(pkg);if(source==null)return;
        Notification n=sbn.getNotification();if(n==null||n.extras==null)return;
        Bundle e=n.extras;CharSequence title=e.getCharSequence(Notification.EXTRA_TITLE),body=e.getCharSequence(Notification.EXTRA_BIG_TEXT);
        if(body==null)body=e.getCharSequence(Notification.EXTRA_TEXT);
        String raw=(title==null?"":title.toString())+" "+(body==null?"":body.toString());
        String filtered=BankNoticeParser.parse(pkg,raw);
        if(filtered!=null)InboxStore.add(this,source,filtered,sbn.getPostTime());
    }
}
