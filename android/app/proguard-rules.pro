# Capacitor & WebView JS bridge keep rules for R8/ProGuard release builds
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,SourceFile,LineNumberTable
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepclassmembers class * extends com.getcapacitor.Plugin {
    public <init>();
    @com.getcapacitor.PluginMethod public <methods>;
}
-keep class * extends com.getcapacitor.Plugin { *; }
-keep class com.getcapacitor.** { *; }
-keep class com.beastpack.wildswarm.MainActivity { *; }
-dontwarn com.google.errorprone.annotations.**
