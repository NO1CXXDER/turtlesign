package com.turtlesign.app;

import android.content.Intent;
import android.media.AudioAttributes;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;

/** Short Korean pronunciation requests, scoped to the visible learning card. */
@CapacitorPlugin(name = "KoreanAudio")
public class KoreanAudioPlugin extends Plugin {
    private final Handler main = new Handler(Looper.getMainLooper());
    private TextToSpeech engine;
    private boolean ready;
    private int generation;
    private PluginCall pending;
    private String utteranceId;
    private Runnable timeout;

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        String id = call.getString("requestId", "");
        if (text.trim().isEmpty() || text.length() > 200 || id.trim().isEmpty()) {
            call.reject("A short Korean expression is required.", "INVALID_REQUEST");
            return;
        }
        main.post(() -> {
            cancelCurrent();
            pending = call;
            utteranceId = id;
            timeout = () -> {
                fail("Korean audio did not respond. Check your text-to-speech settings.", "AUDIO_SETUP_REQUIRED");
                disposeEngine();
            };
            main.postDelayed(timeout, 20000);
            if (ready) {
                startSpeaking();
            } else if (engine == null) {
                int currentGeneration = ++generation;
                engine = new TextToSpeech(getContext(), status -> main.post(() -> {
                    if (currentGeneration != generation) return;
                    if (status != TextToSpeech.SUCCESS) {
                        fail("Set up a text-to-speech engine with Korean audio.", "AUDIO_SETUP_REQUIRED");
                        disposeEngine();
                        return;
                    }
                    ready = true;
                    engine.setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
                    engine.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                        @Override public void onStart(String id) {
                            main.post(() -> {
                                if (!id.equals(utteranceId)) return;
                                JSObject event = new JSObject();
                                event.put("requestId", id);
                                notifyListeners("started", event);
                            });
                        }
                        @Override public void onDone(String id) {
                            main.post(() -> {
                                if (!id.equals(utteranceId)) return;
                                PluginCall call = takePending();
                                if (call != null) call.resolve();
                            });
                        }
                        @Override public void onError(String id) { onError(id, TextToSpeech.ERROR); }
                        @Override public void onError(String id, int errorCode) {
                            main.post(() -> {
                                if (!id.equals(utteranceId)) return;
                                fail("Korean audio could not play. Check your Korean voice settings.",
                                    errorCode == TextToSpeech.ERROR_NOT_INSTALLED_YET
                                        ? "AUDIO_SETUP_REQUIRED" : "AUDIO_ERROR");
                            });
                        }
                        @Override public void onStop(String id, boolean interrupted) {
                            main.post(() -> {
                                if (!id.equals(utteranceId)) return;
                                PluginCall call = takePending();
                                if (call != null) call.resolve(new JSObject().put("canceled", true));
                            });
                        }
                    });
                    startSpeaking();
                }));
            }
        });
    }

    private void startSpeaking() {
        if (pending == null || !ready) return;
        int language = engine.setLanguage(Locale.KOREAN);
        if (language == TextToSpeech.LANG_MISSING_DATA || language == TextToSpeech.LANG_NOT_SUPPORTED) {
            fail("Install or enable a Korean voice in your text-to-speech settings.", "AUDIO_SETUP_REQUIRED");
            return;
        }
        engine.setSpeechRate(0.8f);
        int result = engine.speak(pending.getString("text"), TextToSpeech.QUEUE_FLUSH, null, utteranceId);
        if (result == TextToSpeech.ERROR) fail("Korean audio could not start. Try again.", "AUDIO_ERROR");
    }

    @PluginMethod
    public void stop(PluginCall call) {
        main.post(() -> {
            // A late stop from an old card must not cancel a newer pronunciation.
            if (call.getString("requestId", "").equals(utteranceId)) cancelCurrent();
            call.resolve();
        });
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        main.post(() -> {
            cancelCurrent();
            try {
                Intent intent = new Intent("com.android.settings.TTS_SETTINGS");
                if (intent.resolveActivity(getContext().getPackageManager()) == null) {
                    intent = new Intent(Settings.ACTION_SETTINGS);
                }
                getActivity().startActivity(intent);
                call.resolve();
            } catch (RuntimeException e) {
                call.reject("Open your phone settings and look for Text-to-speech.", "SETTINGS_UNAVAILABLE");
            }
        });
    }

    private PluginCall takePending() {
        PluginCall call = pending;
        pending = null;
        utteranceId = null;
        if (timeout != null) main.removeCallbacks(timeout);
        timeout = null;
        return call;
    }

    private void fail(String message, String code) {
        PluginCall call = takePending();
        if (engine != null) engine.stop();
        if (call != null) call.reject(message, code);
    }

    private void cancelCurrent() {
        PluginCall call = takePending();
        if (engine != null) engine.stop();
        if (call != null) call.resolve(new JSObject().put("canceled", true));
    }

    private void disposeEngine() {
        generation++;
        ready = false;
        if (engine != null) engine.shutdown();
        engine = null;
    }

    @Override protected void handleOnPause() { main.post(this::cancelCurrent); }
    @Override protected void handleOnDestroy() {
        main.post(() -> { cancelCurrent(); disposeEngine(); });
    }
}
