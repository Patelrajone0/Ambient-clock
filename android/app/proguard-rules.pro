# ProGuard / R8 rules for Ambient Clock TWA + Google Play Billing
-keepattributes *Annotation*
-keep class com.google.androidbrowserhelper.trusted.** { *; }
-keep class com.google.androidbrowserhelper.playbilling.** { *; }
-keep class com.android.billingclient.** { *; }
-keep class androidx.browser.** { *; }
-keep class androidx.core.content.FileProvider { *; }
-keep class com.ambient.clock.BillingDelegationService { *; }
-dontwarn org.conscrypt.**
