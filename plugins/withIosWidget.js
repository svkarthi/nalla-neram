const { withDangerousMod, withXcodeProject } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

/**
 * N1: Expo config plugin that scaffolds the iOS WidgetKit extension sources
 * backed by the shared App Group snapshot (`nalla-neram.widget-snapshot.v1`).
 * Requires an Apple Developer App Group capability and EAS/Xcode signing at release build time.
 */
const APP_GROUP = 'group.com.svkarthi.nallaneram';
const WIDGET_DIR_NAME = 'NallaNeramWidget';

const WIDGET_SWIFT = `import WidgetKit
import SwiftUI

struct NallaNeramEntry: TimelineEntry {
    let date: Date
    let tamilDate: String
    let city: String
    let morning: String
    let evening: String
    let rahu: String
    let expired: Bool
}

struct NallaNeramProvider: TimelineProvider {
    private let defaults = UserDefaults(suiteName: "${APP_GROUP}")

    func placeholder(in context: Context) -> NallaNeramEntry {
        NallaNeramEntry(
            date: Date(),
            tamilDate: "நல்ல நேரம்",
            city: "சென்னை",
            morning: "7:30 AM – 8:30 AM",
            evening: "4:30 PM – 5:30 PM",
            rahu: "—",
            expired: false
        )
    }

    func getSnapshot(in context: Context, completion: @escaping (NallaNeramEntry) -> ()) {
        completion(loadEntry(for: Date()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<NallaNeramEntry>) -> ()) {
        let entry = loadEntry(for: Date())
        let nextRefresh = Calendar.current.date(byAdding: .minute, value: 30, to: Date()) ?? Date().addingTimeInterval(1800)
        completion(Timeline(entries: [entry], policy: .after(nextRefresh)))
    }

    private func loadEntry(for date: Date) -> NallaNeramEntry {
        guard let raw = defaults?.string(forKey: "nalla-neram.widget-snapshot.v1"),
              let data = raw.data(using: .utf8),
              let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let days = json["days"] as? [[String: Any]] else {
            return NallaNeramEntry(date: date, tamilDate: "நல்ல நேரம்", city: "Open app to sync", morning: "—", evening: "—", rahu: "—", expired: true)
        }
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        let key = formatter.string(from: date)
        let match = days.first(where: { ($0["dateKey"] as? String) == key })
        let city = (json["placeName"] as? String) ?? ""
        if let m = match {
            return NallaNeramEntry(
                date: date,
                tamilDate: (m["tamilDate"] as? String) ?? "நல்ல நேரம்",
                city: city,
                morning: (m["morning"] as? String) ?? "—",
                evening: (m["evening"] as? String) ?? "—",
                rahu: (m["rahu"] as? String) ?? "—",
                expired: false
            )
        }
        return NallaNeramEntry(date: date, tamilDate: "நல்ல நேரம்", city: city, morning: "Open app to refresh", evening: "—", rahu: "—", expired: true)
    }
}

struct NallaNeramWidgetView: View {
    var entry: NallaNeramEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text(entry.tamilDate).font(.caption).bold().foregroundColor(Color(red: 1.0, green: 0.83, blue: 0.47))
                Spacer()
                Text(entry.city).font(.caption2).foregroundColor(.white.opacity(0.85))
            }
            Text("நல்ல நேரம்: \\(entry.morning)").font(.caption2).bold().foregroundColor(.white)
            if entry.evening != "—" {
                Text("மாலை: \\(entry.evening)").font(.caption2).foregroundColor(.white.opacity(0.9))
            }
            Spacer(minLength: 2)
            Text(entry.expired ? "Tap to refresh timings" : "ராகு: \\(entry.rahu)")
                .font(.caption2)
                .foregroundColor(entry.expired ? Color(red: 1.0, green: 0.83, blue: 0.47) : Color(red: 1.0, green: 0.71, blue: 0.66))
        }
        .padding(12)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .background(LinearGradient(colors: [Color(red: 0.76, green: 0.23, blue: 0.13), Color(red: 0.49, green: 0.10, blue: 0.10)], startPoint: .topLeading, endPoint: .bottomTrailing))
    }
}

@main
struct NallaNeramWidget: Widget {
    let kind: String = "NallaNeramWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: NallaNeramProvider()) { entry in
            NallaNeramWidgetView(entry: entry)
        }
        .configurationDisplayName("நல்ல நேரம்")
        .description("Daily Nalla Neram & Rahu Kalam from your offline city snapshot.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
`;

function withIosWidget(config) {
  return withDangerousMod(config, [
    'ios',
    async (cfg) => {
      const targetDir = path.join(cfg.modRequest.platformProjectRoot, WIDGET_DIR_NAME);
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, 'NallaNeramWidget.swift'), WIDGET_SWIFT, 'utf8');
      return cfg;
    },
  ]);
}

withIosWidget.APP_GROUP = APP_GROUP;
withIosWidget.WIDGET_SWIFT = WIDGET_SWIFT;
module.exports = withIosWidget;
