package uk.household.privateapp.monthlybudget;
import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.webkit.*;
import android.view.*;
import java.io.IOException;
public final class Budget extends Activity {
    private WebView view;
    private static final String ORIGIN="https://appassets.androidplatform.net/";
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        view=new WebView(this);
        view.setBackgroundColor(0xff07091a);
        android.widget.FrameLayout frame=new android.widget.FrameLayout(this); frame.addView(view); if(Build.VERSION.SDK_INT>=35){
            frame.setOnApplyWindowInsetsListener((v,i)->{
                android.graphics.Insets in=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(in.left,in.top,in.right,in.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        WebSettings settings=view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        view.setWebChromeClient(new WebChromeClient());
        view.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request){
                String url=request.getUrl().toString();
                if(!url.startsWith(ORIGIN)) return null;
                String file=url.substring(ORIGIN.length());
                if(file.equals("index.html")||file.equals("app.js")||file.equals("store.js")){
                    try{return new WebResourceResponse(file.endsWith(".js")?"application/javascript":"text/html","UTF-8",getAssets().open(file));}
                    catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",null);
            }
        });
        setContentView(frame);
        view.loadUrl(ORIGIN+"index.html");
    }
    @Override public void onBackPressed(){
        view.evaluateJavascript("(function(){const open=document.querySelectorAll('.ov.open');if(!open.length)return false;open[open.length-1].classList.remove('open');return true})()",result->{
            if(!"true".equals(result)) moveTaskToBack(true);
        });
    }
    @Override protected void onDestroy(){view.destroy();super.onDestroy();}
}
