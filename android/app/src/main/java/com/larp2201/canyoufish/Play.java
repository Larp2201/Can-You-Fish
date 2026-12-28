package com.larp2201.canyoufish;
import android.app.Activity; import android.content.*; import android.net.Uri; import android.os.Bundle; import android.view.Gravity; import android.widget.TextView;
/** Opens the game in the Quest browser. If there is none, any browser. If that fails, says so. */
public class Play extends Activity {
  static final String URL = "https://larp2201.github.io/Can-You-Fish/";
  @Override protected void onCreate(Bundle b) { super.onCreate(b); TextView t = new TextView(this); t.setText("CAN YOU FISH?\n\nOpening the game in the browser.\nThen press PLAY IN VR.\n\nNothing happened? Tap here."); t.setTextSize(26); t.setGravity(Gravity.CENTER); t.setTextColor(0xfffff1d6); t.setBackgroundColor(0xff2a160c); t.setOnClickListener(v -> go(t)); setContentView(t); if (b == null) go(t); }
  void go(TextView t) { Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(URL)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); try { startActivity(new Intent(i).setPackage("com.oculus.browser")); } catch (ActivityNotFoundException e) { try { startActivity(i); } catch (ActivityNotFoundException e2) { t.setText("No browser found. Open this yourself:\n" + URL); } } }
}
