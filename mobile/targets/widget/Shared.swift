import Foundation
import SwiftUI
import UIKit
import WidgetKit

/// Shared store between the app and the widgets.
/// Keys and the snapshot shape mirror mobile/lib/widgetSnapshot.ts; change both together.
enum MLStore {
    static let group = "group.app.marketlingo.aerospace"

    /// Written by the app: one JSON string (see MLSnapshot).
    static let snapshotKey = "ml.widget.snapshot"

    /// Written only by the widgets' own buttons.
    static let pokeCountKey = "ml.widget.pokeCount"
    static let pokeAtKey = "ml.widget.pokeAt"
    static let termQueueKey = "ml.widget.termQueue"
    static let termDeckKey = "ml.widget.termDeck"
    static let termFlippedKey = "ml.widget.termFlipped"
    static let termSeenKey = "ml.widget.termSeen"

    static let homeURL = URL(string: "marketlingo://home")!

    static var defaults: UserDefaults {
        UserDefaults(suiteName: group) ?? UserDefaults.standard
    }
}

enum MLColor {
    static let purple = Color(red: 124 / 255, green: 58 / 255, blue: 237 / 255)
    static let orange = Color(red: 249 / 255, green: 115 / 255, blue: 22 / 255)
    static let green = Color(red: 34 / 255, green: 197 / 255, blue: 94 / 255)
    static let ink = Color(red: 26 / 255, green: 31 / 255, blue: 54 / 255)
    static let night = Color(red: 49 / 255, green: 46 / 255, blue: 74 / 255)
    static let dusk = Color(red: 224 / 255, green: 231 / 255, blue: 241 / 255)
    static let surface = Color(UIColor.systemBackground)

    // The night-violet scene shared with the lesson-complete screen in the app.
    static let night0 = Color(red: 14 / 255, green: 10 / 255, blue: 34 / 255)
    static let night1 = Color(red: 26 / 255, green: 18 / 255, blue: 64 / 255)
    static let night2 = Color(red: 42 / 255, green: 24 / 255, blue: 99 / 255)
    static let violet = Color(red: 139 / 255, green: 92 / 255, blue: 246 / 255)
    static let lavender = Color(red: 196 / 255, green: 181 / 255, blue: 253 / 255)
    static let gold = Color(red: 251 / 255, green: 191 / 255, blue: 36 / 255)
    static let goldSoft = Color(red: 253 / 255, green: 230 / 255, blue: 138 / 255)
    static let ember = Color(red: 251 / 255, green: 146 / 255, blue: 60 / 255)
    static let muted = Color(red: 237 / 255, green: 233 / 255, blue: 254 / 255).opacity(0.66)
}

struct MLTerm: Codable, Hashable {
    let term: String
    let definition: String
}

/// What the app last told the widgets. Every field is optional on the wire so an
/// older or newer app build can never make the widgets fail to decode.
struct MLSnapshot: Codable {
    var day: String
    var signedIn: Bool
    var streak: Int
    var lessonDone: Bool
    var arenaDone: Bool
    var casesDone: Int
    var casesTotal: Int
    var market: String
    var terms: [MLTerm]

    enum CodingKeys: String, CodingKey {
        case day, signedIn, streak, lessonDone, arenaDone, casesDone, casesTotal, market, terms
    }

    init(day: String, signedIn: Bool, streak: Int, lessonDone: Bool, arenaDone: Bool,
         casesDone: Int, casesTotal: Int, market: String, terms: [MLTerm]) {
        self.day = day
        self.signedIn = signedIn
        self.streak = streak
        self.lessonDone = lessonDone
        self.arenaDone = arenaDone
        self.casesDone = casesDone
        self.casesTotal = casesTotal
        self.market = market
        self.terms = terms
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        day = (try? c.decode(String.self, forKey: .day)) ?? ""
        signedIn = (try? c.decode(Bool.self, forKey: .signedIn)) ?? false
        streak = (try? c.decode(Int.self, forKey: .streak)) ?? 0
        lessonDone = (try? c.decode(Bool.self, forKey: .lessonDone)) ?? false
        arenaDone = (try? c.decode(Bool.self, forKey: .arenaDone)) ?? false
        casesDone = (try? c.decode(Int.self, forKey: .casesDone)) ?? 0
        casesTotal = (try? c.decode(Int.self, forKey: .casesTotal)) ?? 3
        market = (try? c.decode(String.self, forKey: .market)) ?? ""
        terms = (try? c.decode([MLTerm].self, forKey: .terms)) ?? []
    }

    static func load() -> MLSnapshot? {
        guard let raw = MLStore.defaults.string(forKey: MLStore.snapshotKey),
              let data = raw.data(using: .utf8) else { return nil }
        return try? JSONDecoder().decode(MLSnapshot.self, from: data)
    }
}

/// Local-day helpers. The app writes days as yyyy-MM-dd in the phone's own time zone.
enum MLDay {
    static let wakeHour = 8
    static let eveningHour = 19

    static func string(_ date: Date) -> String {
        let c = Calendar.current.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    }

    static func hour(_ date: Date) -> Int {
        Calendar.current.component(.hour, from: date)
    }

    static func at(hour: Int, on date: Date) -> Date? {
        Calendar.current.date(bySettingHour: hour, minute: 0, second: 0, of: date)
    }

    static func startOfTomorrow(_ date: Date) -> Date {
        let next = Calendar.current.date(byAdding: .day, value: 1, to: date) ?? date.addingTimeInterval(86_400)
        return Calendar.current.startOfDay(for: next)
    }

    static func yesterdayString(_ date: Date) -> String {
        string(Calendar.current.date(byAdding: .day, value: -1, to: date) ?? date.addingTimeInterval(-86_400))
    }
}

/// The flip-card deck: a queue of term names. "Got it" sends the card to the back,
/// "Again later" brings it back three cards on. A new day or market deals a fresh deck.
enum MLDeck {
    static let againGap = 3

    static func deckID(_ snapshot: MLSnapshot) -> String {
        snapshot.day + "|" + snapshot.market
    }

    static func queue(for snapshot: MLSnapshot?) -> [String] {
        guard let snapshot = snapshot, !snapshot.terms.isEmpty else { return [] }
        let names = snapshot.terms.map { $0.term }
        let defaults = MLStore.defaults
        if defaults.string(forKey: MLStore.termDeckKey) == deckID(snapshot) {
            let stored = (defaults.stringArray(forKey: MLStore.termQueueKey) ?? []).filter { names.contains($0) }
            if !stored.isEmpty { return stored }
        }
        return names
    }

    static func seenToday(for snapshot: MLSnapshot?) -> Int {
        guard let snapshot = snapshot else { return 0 }
        let defaults = MLStore.defaults
        guard defaults.string(forKey: MLStore.termDeckKey) == deckID(snapshot) else { return 0 }
        return defaults.integer(forKey: MLStore.termSeenKey)
    }

    static func flipped(for snapshot: MLSnapshot?) -> Bool {
        guard let snapshot = snapshot else { return false }
        let defaults = MLStore.defaults
        guard defaults.string(forKey: MLStore.termDeckKey) == deckID(snapshot) else { return false }
        return defaults.bool(forKey: MLStore.termFlippedKey)
    }

    static func setFlipped(_ value: Bool) {
        guard let snapshot = MLSnapshot.load() else { return }
        let defaults = MLStore.defaults
        if defaults.string(forKey: MLStore.termDeckKey) != deckID(snapshot) {
            defaults.set(queue(for: snapshot), forKey: MLStore.termQueueKey)
            defaults.set(0, forKey: MLStore.termSeenKey)
            defaults.set(deckID(snapshot), forKey: MLStore.termDeckKey)
        }
        defaults.set(value, forKey: MLStore.termFlippedKey)
    }

    static func advance(gotIt: Bool) {
        guard let snapshot = MLSnapshot.load() else { return }
        var cards = queue(for: snapshot)
        guard !cards.isEmpty else { return }
        let defaults = MLStore.defaults
        let seen = seenToday(for: snapshot)
        let current = cards.removeFirst()
        if gotIt {
            cards.append(current)
        } else {
            cards.insert(current, at: min(againGap, cards.count))
        }
        defaults.set(cards, forKey: MLStore.termQueueKey)
        defaults.set(gotIt ? seen + 1 : seen, forKey: MLStore.termSeenKey)
        defaults.set(deckID(snapshot), forKey: MLStore.termDeckKey)
        defaults.set(false, forKey: MLStore.termFlippedKey)
    }
}

struct MLEntry: TimelineEntry {
    let date: Date
    let snapshot: MLSnapshot?
    let pokeCount: Int
    let pokeAt: Date?
    let term: MLTerm?
    let termFlipped: Bool
    let termsSeen: Int

    static func current(at date: Date) -> MLEntry {
        let defaults = MLStore.defaults
        let snapshot = MLSnapshot.load()
        let pokeStamp = defaults.double(forKey: MLStore.pokeAtKey)
        let first = MLDeck.queue(for: snapshot).first
        let term = snapshot?.terms.first { $0.term == first }
        return MLEntry(
            date: date,
            snapshot: snapshot,
            pokeCount: defaults.integer(forKey: MLStore.pokeCountKey),
            pokeAt: pokeStamp > 0 ? Date(timeIntervalSince1970: pokeStamp) : nil,
            term: term,
            termFlipped: MLDeck.flipped(for: snapshot),
            termsSeen: MLDeck.seenToday(for: snapshot)
        )
    }

    /// Shown in the widget gallery. Terms are copied from the app's own glossary.
    static var sample: MLEntry {
        let now = Date()
        let terms = [
            MLTerm(term: "Backlog", definition: "Orders a company has won but not yet delivered."),
            MLTerm(term: "Aftermarket", definition: "Everything sold after delivery: spare parts, repairs and upgrades."),
            MLTerm(term: "Airworthiness", definition: "Whether an aircraft meets the safety requirements to fly."),
        ]
        let snapshot = MLSnapshot(day: MLDay.string(now), signedIn: true, streak: 12, lessonDone: true,
                                  arenaDone: false, casesDone: 0, casesTotal: 3, market: "aerospace", terms: terms)
        return MLEntry(date: now, snapshot: snapshot, pokeCount: 0, pokeAt: nil,
                       term: terms[0], termFlipped: false, termsSeen: 0)
    }
}

extension MLEntry {
    static let pokeWindow: TimeInterval = 15 * 60

    var signedIn: Bool { snapshot?.signedIn ?? false }
    var isToday: Bool { snapshot?.day == MLDay.string(date) }
    var lessonDone: Bool { isToday && (snapshot?.lessonDone ?? false) }
    var arenaDone: Bool { isToday && (snapshot?.arenaDone ?? false) }
    var casesTotal: Int { max(1, snapshot?.casesTotal ?? 3) }
    var casesDone: Int { isToday ? min(casesTotal, max(0, snapshot?.casesDone ?? 0)) : 0 }

    /// The streak is shown only while the stored number can still be true:
    /// today, or the morning after a day whose lesson was done.
    var streak: Int? {
        guard let snapshot = snapshot, snapshot.signedIn, snapshot.streak > 0 else { return nil }
        if isToday { return snapshot.streak }
        if snapshot.day == MLDay.yesterdayString(date) && snapshot.lessonDone { return snapshot.streak }
        return nil
    }

    var poked: Bool {
        guard let pokeAt = pokeAt else { return false }
        return date.timeIntervalSince(pokeAt) < MLEntry.pokeWindow
    }
}

/// One timeline for all three widgets: entries at the moments Leo's mood changes.
struct MLProvider: TimelineProvider {
    func placeholder(in context: Context) -> MLEntry {
        MLEntry.sample
    }

    func getSnapshot(in context: Context, completion: @escaping (MLEntry) -> Void) {
        completion(context.isPreview ? MLEntry.sample : MLEntry.current(at: Date()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<MLEntry>) -> Void) {
        let now = Date()
        let tomorrow = MLDay.startOfTomorrow(now)
        var dates: [Date] = [now, tomorrow]
        for day in [now, tomorrow] {
            for hour in [MLDay.wakeHour, MLDay.eveningHour] {
                if let moment = MLDay.at(hour: hour, on: day), moment > now { dates.append(moment) }
            }
        }
        let pokeStamp = MLStore.defaults.double(forKey: MLStore.pokeAtKey)
        if pokeStamp > 0 {
            let calm = Date(timeIntervalSince1970: pokeStamp).addingTimeInterval(MLEntry.pokeWindow)
            if calm > now { dates.append(calm) }
        }
        let sorted = dates.sorted()
        let entries = sorted.map { MLEntry.current(at: $0) }
        completion(Timeline(entries: entries, policy: .after(sorted.last ?? tomorrow)))
    }
}
