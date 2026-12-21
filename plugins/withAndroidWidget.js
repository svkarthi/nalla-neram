const { withAndroidManifest, withDangerousMod, withMainActivity, withMainApplication } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const WIDGET_PROVIDER_CLASS = '.widget.NallaNeramWidgetProvider';

const WIDGET_BG_XML = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android"
    android:shape="rectangle">
    <gradient
        android:angle="135"
        android:startColor="#982A1E"
        android:centerColor="#7A1F1F"
        android:endColor="#551414"
        android:type="linear" />
    <corners android:radius="20dp" />
    <stroke
        android:width="1.5dp"
        android:color="#80F5C469" />
</shape>
`;

const WIDGET_SURFACE_XML = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android"
    android:shape="rectangle">
    <solid android:color="#402E0909" />
    <corners android:radius="12dp" />
</shape>
`;

const WIDGET_INFO_XML = `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp"
    android:minHeight="110dp"
    android:targetCellWidth="4"
    android:targetCellHeight="2"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/widget_nalla_neram"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen"
    android:description="@string/widget_description" />
`;

const WIDGET_STRINGS_XML = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="widget_label">நல்ல நேரம் (Nalla Neram)</string>
    <string name="widget_description">தினசரி நல்ல நேரம், ராகு காலம் &amp; கரிநாள்</string>
</resources>
`;

const WIDGET_LAYOUT_XML = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/widget_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/widget_bg"
    android:orientation="vertical"
    android:padding="12dp">

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:gravity="center_vertical"
        android:orientation="horizontal">

        <TextView
            android:id="@+id/widget_title"
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:text="நல்ல நேரம்"
            android:textColor="#F5C469"
            android:textSize="13sp"
            android:textStyle="bold" />

        <TextView
            android:id="@+id/widget_date"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text=""
            android:textColor="#FFF9F0"
            android:textSize="12sp"
            android:textStyle="bold" />
    </LinearLayout>

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="0dp"
        android:layout_marginTop="8dp"
        android:layout_weight="1"
        android:background="@drawable/widget_surface"
        android:gravity="center_vertical"
        android:orientation="horizontal"
        android:padding="10dp">

        <LinearLayout
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:orientation="vertical">

            <TextView
                android:id="@+id/widget_nn_label"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="நல்ல நேரம்"
                android:textColor="#F5C469"
                android:textSize="11sp"
                android:textStyle="bold" />

            <TextView
                android:id="@+id/widget_nn_morning"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:layout_marginTop="2dp"
                android:text=""
                android:textColor="#FFF9F0"
                android:textSize="12sp"
                android:textStyle="bold" />

            <TextView
                android:id="@+id/widget_nn_evening"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text=""
                android:textColor="#EED6C4"
                android:textSize="11sp" />
        </LinearLayout>

        <LinearLayout
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_marginStart="10dp"
            android:layout_weight="1"
            android:orientation="vertical">

            <TextView
                android:id="@+id/widget_rahu_label"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="ராகு காலம்"
                android:textColor="#FFB4A9"
                android:textSize="11sp"
                android:textStyle="bold" />

            <TextView
                android:id="@+id/widget_rahu"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:layout_marginTop="2dp"
                android:text=""
                android:textColor="#FFF9F0"
                android:textSize="12sp"
                android:textStyle="bold" />

            <TextView
                android:id="@+id/widget_yama"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text=""
                android:textColor="#EED6C4"
                android:textSize="11sp" />
        </LinearLayout>
    </LinearLayout>
</LinearLayout>
`;

const WIDGET_PROVIDER_KT = (pkg) => `package ${pkg}.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.os.Build
import android.widget.RemoteViews
import ${pkg}.MainActivity
import ${pkg}.R
import java.util.Calendar

class NallaNeramWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (appWidgetId in appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        val action = intent.action
        if (
            action == Intent.ACTION_DATE_CHANGED ||
            action == Intent.ACTION_TIME_CHANGED ||
            action == Intent.ACTION_TIMEZONE_CHANGED
        ) {
            updateAll(context)
        }
    }

    companion object {
        fun updateAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val component = android.content.ComponentName(context, NallaNeramWidgetProvider::class.java)
            val ids = manager.getAppWidgetIds(component)
            if (ids.isNotEmpty()) {
                for (id in ids) {
                    updateWidget(context, manager, id)
                }
            }
        }
        fun updateWidget(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetId: Int
        ) {
            val views = RemoteViews(context.packageName, R.layout.widget_nalla_neram)
            val snapshot = readSnapshot(context)
            var rendered = false
            var matchedDateKey: String? = null

            val labels = snapshot?.optJSONObject("labels")
            val isEn = snapshot?.optString("language", "ta") == "en"
            val titleText = labels?.optString("title")?.takeIf { it.isNotEmpty() } ?: if (isEn) "Nalla Neram" else "நல்ல நேரம்"
            val nnLabel = labels?.optString("nallaNeram")?.takeIf { it.isNotEmpty() } ?: if (isEn) "Nalla Neram" else "நல்ல நேரம்"
            val rahuLabel = labels?.optString("rahu")?.takeIf { it.isNotEmpty() } ?: if (isEn) "Rahu Kalam" else "ராகு காலம்"
            val karinaalLabel = labels?.optString("karinaal")?.takeIf { it.isNotEmpty() } ?: if (isEn) "Karinaal" else "கரிநாள்"
            val syncPrompt = labels?.optString("syncPrompt")?.takeIf { it.isNotEmpty() } ?: if (isEn) "Open app to sync" else "புதுப்பிக்க செயலியைத் திறக்கவும்"
            val refreshPrompt = labels?.optString("refreshPrompt")?.takeIf { it.isNotEmpty() } ?: if (isEn) "Tap to refresh" else "தட்டிப் புதுப்பிக்கவும்"

            views.setTextViewText(R.id.widget_title, titleText)
            views.setTextViewText(R.id.widget_nn_label, nnLabel)
            views.setTextViewText(R.id.widget_rahu_label, rahuLabel)

            if (snapshot != null) {
                try {
                    val tzId = snapshot.optString("timeZone", "UTC")
                    val cal = Calendar.getInstance(java.util.TimeZone.getTimeZone(tzId))
                    val dateKey = String.format(
                        java.util.Locale.US,
                        "%04d-%02d-%02d",
                        cal.get(Calendar.YEAR),
                        cal.get(Calendar.MONTH) + 1,
                        cal.get(Calendar.DAY_OF_MONTH)
                    )
                    val city = snapshot.optString("placeName", "")
                    val days = snapshot.optJSONArray("days")
                    var matched: org.json.JSONObject? = null
                    if (days != null) {
                        for (i in 0 until days.length()) {
                            val d = days.optJSONObject(i)
                            if (d != null && d.optString("dateKey") == dateKey) {
                                matched = d
                                break
                            }
                        }
                    }
                    if (matched != null) {
                        matchedDateKey = dateKey
                        val tamilDate = matched.optString("tamilDate", titleText)
                        views.setTextViewText(R.id.widget_date, if (city.isNotEmpty()) "\$city · \$tamilDate" else tamilDate)
                        views.setTextViewText(R.id.widget_nn_morning, matched.optString("morning", "—"))
                        views.setTextViewText(R.id.widget_nn_evening, matched.optString("evening", "—"))
                        views.setTextViewText(R.id.widget_rahu, matched.optString("rahu", "—"))
                        views.setTextViewText(R.id.widget_yama, if (matched.optBoolean("karinaal", false)) karinaalLabel else "")
                        rendered = true
                    }
                } catch (_: Throwable) {
                    rendered = false
                }
            }

            if (!rendered) {
                // Honest expired/unsynced state: preserve trustworthy city-local date when available.
                val tzId = snapshot?.optString("timeZone")?.takeIf { it.isNotEmpty() }
                val city = snapshot?.optString("placeName", "") ?: ""
                val localDateText = if (tzId != null) {
                    val cal = Calendar.getInstance(java.util.TimeZone.getTimeZone(tzId))
                    val d = String.format(
                        java.util.Locale.US,
                        "%04d-%02d-%02d",
                        cal.get(Calendar.YEAR),
                        cal.get(Calendar.MONTH) + 1,
                        cal.get(Calendar.DAY_OF_MONTH)
                    )
                    if (city.isNotEmpty()) "\$city · \$d" else d
                } else syncPrompt
                views.setTextViewText(R.id.widget_date, localDateText)
                views.setTextViewText(R.id.widget_nn_morning, refreshPrompt)
                views.setTextViewText(R.id.widget_nn_evening, "—")
                views.setTextViewText(R.id.widget_rahu, "—")
                views.setTextViewText(R.id.widget_yama, syncPrompt)
            }

            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
                if (!matchedDateKey.isNullOrEmpty()) {
                    action = "com.svkarthi.nallaneram.WIDGET_OPEN_\$matchedDateKey"
                    putExtra("widget_date", matchedDateKey)
                }
            }
            val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            } else {
                PendingIntent.FLAG_UPDATE_CURRENT
            }
            val pendingIntent = PendingIntent.getActivity(context, appWidgetId, launchIntent, flags)
            views.setOnClickPendingIntent(R.id.widget_root, pendingIntent)

            appWidgetManager.updateAppWidget(appWidgetId, views)
        }

        private fun readSnapshot(context: Context): org.json.JSONObject? {
            return try {
                val dbFile = context.getDatabasePath("RKStorage")
                if (!dbFile.exists()) return null
                val db = android.database.sqlite.SQLiteDatabase.openDatabase(
                    dbFile.path,
                    null,
                    android.database.sqlite.SQLiteDatabase.OPEN_READONLY
                )
                try {
                    val cursor = db.rawQuery(
                        "SELECT value FROM catalystLocalStorage WHERE key = ?",
                        arrayOf("nalla-neram.widget-snapshot.v1")
                    )
                    try {
                        if (cursor.moveToFirst()) {
                            val raw = cursor.getString(0)
                            if (!raw.isNullOrEmpty()) org.json.JSONObject(raw) else null
                        } else null
                    } finally {
                        cursor.close()
                    }
                } finally {
                    db.close()
                }
            } catch (_: Throwable) {
                null
            }
        }
    }
}
`;

const WIDGET_MODULE_KT = (pkg) => `package ${pkg}.widget

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class NallaNeramWidgetModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "NallaNeramWidget"

    @ReactMethod
    fun refresh() {
        try {
            NallaNeramWidgetProvider.updateAll(reactApplicationContext)
        } catch (_: Throwable) {
            // Ignore when no widget instance is placed or provider unavailable.
        }
    }

    @ReactMethod
    fun consumePendingDate(promise: Promise) {
        try {
            val activity = reactApplicationContext.currentActivity
            val intent = activity?.intent
            val dateKey = intent?.getStringExtra("widget_date")
            if (!dateKey.isNullOrEmpty()) {
                intent.removeExtra("widget_date")
                promise.resolve(dateKey)
            } else {
                promise.resolve(null)
            }
        } catch (_: Throwable) {
            promise.resolve(null)
        }
    }
}
`;

/** Ensures MainActivity updates its intent on warm widget tap (idempotent). */
function addWidgetIntentHandlerToMainActivity(src) {
  if (src.includes('widget_date')) return src;
  let out = src;
  if (!out.includes('import android.content.Intent')) {
    out = out.replace(/^(package [^\n]+\n)/m, '$1\nimport android.content.Intent\n');
  }
  const hook = `
  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    if (intent.hasExtra("widget_date")) {
      setIntent(intent)
    }
  }
`;
  if (/override fun onNewIntent\(/.test(out)) {
    out = out.replace(
      /(super\.onNewIntent\([^\n]*\))/,
      '$1\n    if (intent.hasExtra("widget_date")) { setIntent(intent) }',
    );
  } else {
    out = out.replace(/(class MainActivity\s*:\s*ReactActivity\(\)\s*\{)/, `$1\n${hook}`);
  }
  return out;
}

const WIDGET_PACKAGE_KT = (pkg) => `package ${pkg}.widget

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class NallaNeramWidgetPackage : ReactPackage {
    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
        listOf(NallaNeramWidgetModule(reactContext))

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
        emptyList()
}
`;

/** Registers NallaNeramWidgetPackage inside MainApplication.kt (idempotent). */
function addWidgetPackageToMainApplication(src, pkg = 'com.svkarthi.nallaneram') {
  if (src.includes('NallaNeramWidgetPackage')) return src;
  let out = src;
  const imp = `import ${pkg}.widget.NallaNeramWidgetPackage`;
  if (!out.includes(imp)) {
    out = out.replace(/^(package [^\n]+\n)/m, `$1\n${imp}\n`);
  }
  if (/PackageList\(this\)\.packages\.apply\s*\{/.test(out)) {
    out = out.replace(
      /(PackageList\(this\)\.packages\.apply\s*\{)/,
      '$1\n          add(NallaNeramWidgetPackage())',
    );
  } else if (/override fun getPackages\(\): List<ReactPackage> =/.test(out)) {
    out = out.replace(
      /(override fun getPackages\(\): List<ReactPackage> =\s*PackageList\(this\)\.packages)/,
      '$1.toMutableList().apply { add(NallaNeramWidgetPackage()) }',
    );
  }
  return out;
}

function writeFileEnsureDir(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

module.exports = function withAndroidWidget(config) {
  config = withAndroidManifest(config, (mod) => {
    const app = mod.modResults.manifest.application?.[0];
    if (!app) return mod;
    app.receiver = app.receiver || [];
    const exists = app.receiver.some((r) => r.$?.['android:name'] === WIDGET_PROVIDER_CLASS);
    if (!exists) {
      app.receiver.push({
        $: {
          'android:name': WIDGET_PROVIDER_CLASS,
          'android:exported': 'true',
          'android:label': '@string/widget_label',
        },
        'intent-filter': [
          {
            action: [
              { $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } },
              { $: { 'android:name': 'android.intent.action.DATE_CHANGED' } },
              { $: { 'android:name': 'android.intent.action.TIME_SET' } },
              { $: { 'android:name': 'android.intent.action.TIMEZONE_CHANGED' } },
            ],
          },
        ],
        'meta-data': [
          {
            $: {
              'android:name': 'android.appwidget.provider',
              'android:resource': '@xml/nalla_neram_widget_info',
            },
          },
        ],
      });
    }
    return mod;
  });

  config = withDangerousMod(config, [
    'android',
    async (mod) => {
      const pkg = mod.android?.package || 'com.svkarthi.nallaneram';
      const pkgPath = pkg.replace(/\./g, '/');
      const mainDir = path.join(mod.modRequest.platformProjectRoot, 'app', 'src', 'main');

      writeFileEnsureDir(path.join(mainDir, 'res', 'drawable', 'widget_bg.xml'), WIDGET_BG_XML);
      writeFileEnsureDir(path.join(mainDir, 'res', 'drawable', 'widget_surface.xml'), WIDGET_SURFACE_XML);
      writeFileEnsureDir(path.join(mainDir, 'res', 'xml', 'nalla_neram_widget_info.xml'), WIDGET_INFO_XML);
      writeFileEnsureDir(path.join(mainDir, 'res', 'values', 'widget_strings.xml'), WIDGET_STRINGS_XML);
      writeFileEnsureDir(path.join(mainDir, 'res', 'layout', 'widget_nalla_neram.xml'), WIDGET_LAYOUT_XML);
      writeFileEnsureDir(
        path.join(mainDir, 'java', pkgPath, 'widget', 'NallaNeramWidgetProvider.kt'),
        WIDGET_PROVIDER_KT(pkg),
      );
      writeFileEnsureDir(
        path.join(mainDir, 'java', pkgPath, 'widget', 'NallaNeramWidgetModule.kt'),
        WIDGET_MODULE_KT(pkg),
      );
      writeFileEnsureDir(
        path.join(mainDir, 'java', pkgPath, 'widget', 'NallaNeramWidgetPackage.kt'),
        WIDGET_PACKAGE_KT(pkg),
      );
      return mod;
    },
  ]);

  config = withMainApplication(config, (mod) => {
    if (mod.modResults.language === 'kt') {
      const pkg = mod.android?.package || 'com.svkarthi.nallaneram';
      mod.modResults.contents = addWidgetPackageToMainApplication(mod.modResults.contents, pkg);
    }
    return mod;
  });

  config = withMainActivity(config, (mod) => {
    if (mod.modResults.language === 'kt') {
      mod.modResults.contents = addWidgetIntentHandlerToMainActivity(mod.modResults.contents);
    }
    return mod;
  });

  return config;
};

module.exports.addWidgetPackageToMainApplication = addWidgetPackageToMainApplication;
module.exports.addWidgetIntentHandlerToMainActivity = addWidgetIntentHandlerToMainActivity;
