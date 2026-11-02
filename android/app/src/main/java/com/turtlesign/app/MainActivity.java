package com.turtlesign.app;

import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        registerPlugin(KoreanAudioPlugin.class);
        super.onCreate(savedInstanceState);
        // The web UI consumes internal navigation; an unobstructed Home lets users leave.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView() != null) {
                    getBridge().getWebView().evaluateJavascript(
                        "window.SignKorean && window.SignKorean.handleBack ? window.SignKorean.handleBack() : true",
                        result -> {
                            if ("false".equals(result) && !isFinishing() && !isDestroyed()) {
                                moveTaskToBack(true);
                            }
                        }
                    );
                }
            }
        });
    }
}
