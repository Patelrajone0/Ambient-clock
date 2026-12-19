# ProGuard / R8 rules for Ambient Clock TWA
-keepattributes *Annotation*
-keep class com.google.androidbrowserhelper.trusted.** { *; }
-keep class androidx.browser.** { *; }
-keep class androidx.core.content.FileProvider { *; }
-dontwarn org.conscrypt.**
