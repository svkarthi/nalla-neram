const { withAndroidManifest, withDangerousMod } = require('@expo/config-plugins');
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
    <string name="widget_description">தினசரி நல்ல நேரம், ராகு காலம் &amp; எமகண்டம்</string>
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

    companion object {
        fun updateWidget(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetId: Int
        ) {
            val views = RemoteViews(context.packageName, R.layout.widget_nalla_neram)
            val snapshot = readSnapshot(context)
            var rendered = false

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
                // Honest expired/unsynced state instead of showing hardcoded weekday tables.
                views.setTextViewText(R.id.widget_date, syncPrompt)
                views.setTextViewText(R.id.widget_nn_morning, refreshPrompt)
                views.setTextViewText(R.id.widget_nn_evening, "—")
                views.setTextViewText(R.id.widget_rahu, "—")
                views.setTextViewText(R.id.widget_yama, "")
            }

            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            } else {
                PendingIntent.FLAG_UPDATE_CURRENT
            }
            val pendingIntent = PendingIntent.getActivity(context, 0, launchIntent, flags)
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
            action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }],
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
      return mod;
    },
  ]);

  return config;
};
