import AppIntents
import SwiftUI
import WidgetKit

// The widgets speak the app's own language (see app/daily-leo.tsx and Home): the theme's plain
// background, a small purple eyebrow over a heavy headline, Leo, the orange streak badge and purple
// buttons. Light or dark follows the phone. The only motion is the system's own transitions:
// Leo swaps with a soft pop, numbers roll and the flip card slides between front and back.

// MARK: - Shared pieces

struct MLEyebrow: View {
    let text: String

    var body: some View {
        Text(text.uppercased())
            .font(.system(size: 10, weight: .black))
            .tracking(1.1)
            .foregroundStyle(MLColor.accent)
            .lineLimit(1)
            .widgetAccentable()
    }
}

struct MLStreakBadge: View {
    let streak: Int

    var body: some View {
        HStack(spacing: 4) {
            Image(systemName: "flame.fill")
                .font(.system(size: 11, weight: .bold))
            Text("\(streak)")
                .font(.system(size: 14, weight: .black))
                .contentTransition(.numericText(value: Double(streak)))
        }
        .foregroundStyle(MLColor.streak)
        .padding(.horizontal, 9)
        .padding(.vertical, 4)
        .background(MLColor.streakSurface, in: Capsule())
        .overlay(Capsule().strokeBorder(MLColor.streakBorder, lineWidth: 1))
        .widgetAccentable()
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(streak) day streak")
    }
}

// MARK: - Leo

struct MLLook {
    let eyebrow: String
    let image: String
    let line: String
    let imageHeight: CGFloat
}

enum MLMood {
    /// Picks today's line from a set, so Leo doesn't repeat himself every day.
    static func pick<T>(_ items: [T], _ date: Date) -> T {
        items[MLDay.dayIndex(date) % items.count]
    }

    /// Lines Leo cycles through when tapped before today's lesson is done.
    static let pokes: [(image: String, line: String)] = [
        ("LeoSassy", "Stop poking. Start learning."),
        ("LeoThinking", "Five minutes. I timed it."),
        ("LeoSassy", "I see you avoiding it."),
        ("LeoJumping", "Okay, okay. Let’s go!"),
    ]

    /// And once it is done.
    static let donePokes: [(image: String, line: String)] = [
        ("LeoWaving", "See you tomorrow."),
        ("LeoJumping", "Go touch grass. You earned it."),
        ("LeoWaving", "Still proud of you."),
    ]

    static let ready = [
        "Today’s lesson is ready.",
        "Five minutes. Less than a reel.",
        "I made you a lesson. Open it.",
        "Your lesson misses you. Weirdly.",
        "Still faster than scrolling.",
    ]

    static let done: [(image: String, line: String)] = [
        ("LeoCelebrating", "Your streak is safe."),
        ("LeoJumping", "Look at you, learning things."),
        ("LeoCelebrating", "Done already? Show-off."),
        ("LeoJumping", "Streak safe. You may scroll."),
    ]

    static let sleepy = [
        "Wake me when you’re ready.",
        "Zzz… lesson… zzz…",
        "Too early. Even for me.",
    ]

    static func look(for entry: MLEntry) -> MLLook {
        let date = entry.date
        guard entry.signedIn else {
            return MLLook(eyebrow: "MarketLingo", image: "LeoWaving", line: "Psst. Open the app.", imageHeight: 84)
        }
        if entry.lessonDone {
            if entry.poked {
                let pick = donePokes[max(0, entry.pokeCount - 1) % donePokes.count]
                return MLLook(eyebrow: "Done today", image: pick.image, line: pick.line, imageHeight: 84)
            }
            let today = pick(done, date)
            return MLLook(eyebrow: "Done today", image: today.image, line: today.line, imageHeight: 84)
        }
        if entry.poked {
            let pick = pokes[max(0, entry.pokeCount - 1) % pokes.count]
            return MLLook(eyebrow: "Leo", image: pick.image, line: pick.line, imageHeight: 84)
        }
        let hour = MLDay.hour(date)
        if hour < MLDay.wakeHour {
            return MLLook(eyebrow: "Good morning", image: "LeoSleeping", line: pick(sleepy, date), imageHeight: 62)
        }
        // The later it gets, the more dramatic Leo becomes.
        if hour >= MLDay.lastCallHour {
            return MLLook(eyebrow: "Last call", image: "LeoSassy", line: "No pressure. (Pressure.)", imageHeight: 82)
        }
        if hour >= MLDay.lateHour {
            let line = entry.streak.map { "Your \($0)-day streak is sweating." } ?? "The lesson is still waiting. Patiently."
            return MLLook(eyebrow: "Late night", image: "LeoRain", line: line, imageHeight: 82)
        }
        if hour >= MLDay.eveningHour {
            let line = entry.streak != nil ? "Don’t let the streak slip tonight." : "Still time for today’s lesson."
            return MLLook(eyebrow: "Tonight", image: "LeoRain", line: line, imageHeight: 82)
        }
        return MLLook(eyebrow: "Today", image: "LeoWaving", line: pick(ready, date), imageHeight: 84)
    }
}

struct LeoWidgetView: View {
    let entry: MLEntry

    var body: some View {
        let look = MLMood.look(for: entry)
        ZStack(alignment: .bottomTrailing) {
            VStack(alignment: .leading, spacing: 4) {
                MLEyebrow(text: look.eyebrow)
                Text(look.line)
                    .font(.system(size: 15, weight: .black))
                    .foregroundStyle(MLColor.textPrimary)
                    .lineLimit(4)
                    .minimumScaleFactor(0.8)
                    .frame(maxWidth: 88, alignment: .leading)
                    .contentTransition(.opacity)
                Spacer(minLength: 0)
                if let streak = entry.streak {
                    MLStreakBadge(streak: streak)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)

            Button(intent: PokeLeoIntent()) {
                Image(look.image)
                    .resizable()
                    .scaledToFit()
                    .frame(height: look.imageHeight)
                    .id(look.image)
                    .transition(.scale(scale: 0.85).combined(with: .opacity))
            }
            .buttonStyle(.plain)
            .padding(.trailing, -6)
            .padding(.bottom, -4)
            .accessibilityLabel("Poke Leo")
        }
        .widgetURL(MLStore.homeURL)
        .containerBackground(for: .widget) { MLColor.bg }
    }
}

struct LeoWidget: Widget {
    let kind = "MLLeoWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: MLProvider()) { entry in
            LeoWidgetView(entry: entry)
        }
        .configurationDisplayName("Leo")
        .description("Leo keeps an eye on your streak. Tap him and see.")
        .supportedFamilies([.systemSmall])
    }
}

// MARK: - Today's path

struct MLStep: Identifiable {
    let id: String
    let name: String
    let detail: String
    let fraction: Double
    let done: Bool
    let next: Bool
}

enum MLPath {
    /// Same order as Home: lesson, then Daily Arena, then the day's Deep Cases.
    static func steps(for entry: MLEntry) -> [MLStep] {
        let lesson = entry.lessonDone
        let arena = entry.arenaDone
        let cases = entry.casesDone
        let total = entry.casesTotal
        let casesFinished = cases >= total
        return [
            MLStep(id: "lesson", name: "Lesson", detail: lesson ? "Done" : "Leo is waiting",
                   fraction: lesson ? 1 : 0, done: lesson, next: !lesson),
            MLStep(id: "arena", name: "Daily Arena",
                   detail: arena ? "Done" : (lesson ? "Your move" : "After the lesson"),
                   fraction: arena ? 1 : 0, done: arena, next: lesson && !arena),
            MLStep(id: "case", name: "Deep Case",
                   detail: casesFinished ? "Done" : "\(cases) of \(total) solved",
                   fraction: Double(cases) / Double(total), done: casesFinished,
                   next: lesson && arena && !casesFinished),
        ]
    }

    static func doneCount(for entry: MLEntry) -> Int {
        steps(for: entry).filter(\.done).count
    }
}

struct MLStepRing: View {
    let step: MLStep

    var body: some View {
        ZStack {
            if step.done {
                Circle().fill(MLColor.accentFill)
                Image(systemName: "checkmark")
                    .font(.system(size: 9, weight: .black))
                    .foregroundStyle(Color.white)
            } else {
                Circle().stroke(MLColor.border, lineWidth: 3)
                Circle()
                    .trim(from: 0, to: step.fraction)
                    .stroke(MLColor.accent, style: StrokeStyle(lineWidth: 3, lineCap: .round))
                    .rotationEffect(.degrees(-90))
            }
        }
        .frame(width: 22, height: 22)
        .widgetAccentable()
    }
}

struct MLStepRow: View {
    let step: MLStep

    var body: some View {
        HStack(spacing: 8) {
            MLStepRing(step: step)
            VStack(alignment: .leading, spacing: 0) {
                Text(step.name)
                    .font(.system(size: 13, weight: .heavy))
                    .foregroundStyle(MLColor.textPrimary)
                    .lineLimit(1)
                Text(step.detail)
                    .font(.system(size: 10.5, weight: .bold))
                    .foregroundStyle(step.next ? MLColor.accent : MLColor.textSecondary)
                    .lineLimit(1)
                    .contentTransition(.opacity)
            }
            Spacer(minLength: 0)
        }
        .padding(.vertical, 4)
        .padding(.horizontal, 6)
        .background(step.next ? MLColor.accentSoft : Color.clear,
                    in: RoundedRectangle(cornerRadius: 12, style: .continuous))
        .accessibilityElement(children: .combine)
    }
}

struct TodayPathView: View {
    let entry: MLEntry

    var body: some View {
        let done = MLPath.doneCount(for: entry)
        VStack(alignment: .leading, spacing: 4) {
            HStack(alignment: .firstTextBaseline) {
                MLEyebrow(text: done == 3 ? "Legend." : "Today’s path")
                Spacer(minLength: 0)
                if entry.signedIn {
                    Text("\(done)/3")
                        .font(.system(size: 12, weight: .black))
                        .foregroundStyle(MLColor.textSecondary)
                        .contentTransition(.numericText(value: Double(done)))
                        .accessibilityLabel("\(done) of 3 done")
                }
            }
            .padding(.horizontal, 6)
            .padding(.bottom, 2)

            if entry.signedIn {
                ForEach(MLPath.steps(for: entry)) { step in
                    MLStepRow(step: step)
                }
            } else {
                Text("Open MarketLingo to see today’s steps.")
                    .font(.system(size: 15, weight: .black))
                    .foregroundStyle(MLColor.textPrimary)
                    .padding(.horizontal, 6)
            }
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .widgetURL(MLStore.homeURL)
        .containerBackground(for: .widget) { MLColor.bg }
    }
}

struct TodayPathWidget: Widget {
    let kind = "MLTodayPathWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: MLProvider()) { entry in
            TodayPathView(entry: entry)
        }
        .configurationDisplayName("Today’s path")
        .description("Your lesson, Daily Arena and Deep Cases for today.")
        .supportedFamilies([.systemSmall])
    }
}

// MARK: - Flip card

struct MLPillLabel: View {
    let title: String
    let filled: Bool

    var body: some View {
        Text(title)
            .font(.system(size: 14, weight: .heavy))
            .foregroundStyle(filled ? Color.white : MLColor.accent)
            .lineLimit(1)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 9)
            .background(filled ? MLColor.accentFill : MLColor.accentSoft,
                        in: RoundedRectangle(cornerRadius: 14, style: .continuous))
    }
}

struct FlipCardView: View {
    let entry: MLEntry

    var body: some View {
        Group {
            if let term = entry.term {
                if entry.termFlipped {
                    back(term)
                        .transition(.push(from: .trailing))
                } else {
                    front(term)
                        .transition(.push(from: .leading))
                }
            } else {
                empty
            }
        }
        .widgetURL(MLStore.homeURL)
        .containerBackground(for: .widget) { MLColor.bg }
    }

    /// A different nudge per term, so the card doesn't read the same every time.
    static let prompts = [
        "Do you remember what it means?",
        "Bet you know this one.",
        "Say it out loud first. Then flip.",
        "No peeking. Okay, peek.",
    ]

    static func prompt(for term: MLTerm) -> String {
        let seed = term.term.unicodeScalars.reduce(0) { ($0 &* 31 &+ Int($1.value)) & 0x7FFFFFFF }
        return prompts[seed % prompts.count]
    }

    private var header: some View {
        HStack {
            MLEyebrow(text: "Term of the day")
            Spacer(minLength: 0)
            if entry.termsSeen > 0 {
                Text("\(entry.termsSeen) today")
                    .font(.system(size: 11, weight: .bold))
                    .foregroundStyle(MLColor.textSecondary)
                    .contentTransition(.numericText(value: Double(entry.termsSeen)))
            }
        }
    }

    private var leo: some View {
        Image("LeoReading")
            .resizable()
            .scaledToFit()
            .frame(height: 104)
            .accessibilityHidden(true)
    }

    private func front(_ term: MLTerm) -> some View {
        HStack(alignment: .bottom, spacing: 8) {
            VStack(alignment: .leading, spacing: 4) {
                header
                Text(term.term)
                    .font(.system(size: 28, weight: .black))
                    .foregroundStyle(MLColor.textPrimary)
                    .lineLimit(2)
                    .minimumScaleFactor(0.55)
                    .invalidatableContent()
                Text(FlipCardView.prompt(for: term))
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(MLColor.textSecondary)
                    .lineLimit(2)
                Spacer(minLength: 0)
                Button(intent: FlipTermIntent()) {
                    Text("Flip")
                        .font(.system(size: 14, weight: .heavy))
                        .foregroundStyle(Color.white)
                        .padding(.horizontal, 26)
                        .padding(.vertical, 9)
                        .background(MLColor.accentFill, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
                .buttonStyle(.plain)
                .widgetAccentable()
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            leo
        }
    }

    private func back(_ term: MLTerm) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            MLEyebrow(text: term.term)
            Text(term.definition)
                .font(.system(size: 15, weight: .bold))
                .foregroundStyle(MLColor.textPrimary)
                .lineLimit(4)
                .minimumScaleFactor(0.7)
                .frame(maxWidth: .infinity, alignment: .leading)
                .invalidatableContent()
            Spacer(minLength: 0)
            HStack(spacing: 10) {
                Button(intent: AgainTermIntent()) {
                    MLPillLabel(title: "Not yet", filled: false)
                }
                .buttonStyle(.plain)
                Button(intent: GotItTermIntent()) {
                    MLPillLabel(title: "Knew it", filled: true)
                }
                .buttonStyle(.plain)
                .widgetAccentable()
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    private var empty: some View {
        HStack(alignment: .bottom, spacing: 8) {
            VStack(alignment: .leading, spacing: 6) {
                header
                Text("No terms yet. Open the app, I’ll wait.")
                    .font(.system(size: 16, weight: .black))
                    .foregroundStyle(MLColor.textPrimary)
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            leo
        }
    }
}

struct FlipCardWidget: Widget {
    let kind = "MLFlipCardWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: MLProvider()) { entry in
            FlipCardView(entry: entry)
        }
        .configurationDisplayName("Flip card")
        .description("A term from your industry. Flip it to check yourself.")
        .supportedFamilies([.systemMedium])
    }
}
