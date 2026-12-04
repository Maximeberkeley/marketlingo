import AppIntents
import SwiftUI
import WidgetKit

// Playful widgets: a purple tile holding a white card, Leo peeking over or leaning on it, heavy rounded
// type and chunky buttons with a darker lip, like a key you can press. Leo's line rotates daily and gets
// more dramatic as the evening goes on. Light or dark follows the phone. The only motion is the system's
// own transitions: Leo swaps with a soft pop, numbers roll and the flip card slides between its sides.

// MARK: - Shared pieces

struct MLFrame: View {
    var body: some View {
        LinearGradient(colors: [MLColor.frameTop, MLColor.frameBottom], startPoint: .topLeading, endPoint: .bottomTrailing)
    }
}

/// A rounded face with a darker lip under it, so it reads as something you can press.
struct MLChunky<Content: View>: View {
    var face: Color = MLColor.face
    var lip: Color = MLColor.faceLip
    var radius: CGFloat = 18
    var depth: CGFloat = 3
    @ViewBuilder let content: Content

    var body: some View {
        content
            .background(face, in: RoundedRectangle(cornerRadius: radius, style: .continuous))
            .background(
                RoundedRectangle(cornerRadius: radius, style: .continuous)
                    .fill(lip)
                    .offset(y: depth)
            )
            .padding(.bottom, depth)
    }
}

struct MLButtonLabel: View {
    let title: String
    var icon: String? = nil
    var filled = true

    var body: some View {
        MLChunky(face: filled ? MLColor.accentFill : MLColor.face,
                 lip: filled ? MLColor.lip : MLColor.faceLip, radius: 14, depth: 3) {
            HStack(spacing: 6) {
                if let icon { Image(systemName: icon).font(.system(size: 12, weight: .black)) }
                Text(title).font(.system(size: 14, weight: .black, design: .rounded))
            }
            .foregroundStyle(filled ? Color.white : MLColor.accent)
            .lineLimit(1)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 8)
        }
        .widgetAccentable()
    }
}

struct MLFlameBadge: View {
    let streak: Int

    var body: some View {
        MLChunky(face: MLColor.flame, lip: MLColor.flameLip, radius: 12, depth: 2) {
            HStack(spacing: 4) {
                Image(systemName: "flame.fill").font(.system(size: 12, weight: .black))
                Text("\(streak)")
                    .font(.system(size: 15, weight: .black, design: .rounded))
                    .contentTransition(.numericText(value: Double(streak)))
            }
            .foregroundStyle(Color.white)
            .padding(.horizontal, 10)
            .padding(.vertical, 3)
        }
        .widgetAccentable()
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(streak) day streak")
    }
}

struct MLTag: View {
    let text: String

    var body: some View {
        Text(text)
            .font(.system(size: 11, weight: .black, design: .rounded))
            .foregroundStyle(MLColor.accent)
            .lineLimit(1)
            .padding(.horizontal, 9)
            .padding(.vertical, 3)
            .background(MLColor.accentMedium, in: Capsule())
    }
}

// MARK: - Leo

enum MLDeco {
    case none, sweat, sleep, sparkle, alert
}

struct MLLook {
    let image: String
    let line: String
    let deco: MLDeco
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
            return MLLook(image: "LeoWaving", line: "Psst. Open the app.", deco: .none)
        }
        if entry.lessonDone {
            if entry.poked {
                let pick = donePokes[max(0, entry.pokeCount - 1) % donePokes.count]
                return MLLook(image: pick.image, line: pick.line, deco: .sparkle)
            }
            let today = pick(done, date)
            return MLLook(image: today.image, line: today.line, deco: .sparkle)
        }
        if entry.poked {
            let pick = pokes[max(0, entry.pokeCount - 1) % pokes.count]
            return MLLook(image: pick.image, line: pick.line, deco: .alert)
        }
        let hour = MLDay.hour(date)
        if hour < MLDay.wakeHour {
            return MLLook(image: "LeoSleeping", line: pick(sleepy, date), deco: .sleep)
        }
        // The later it gets, the more dramatic Leo becomes.
        if hour >= MLDay.lastCallHour {
            return MLLook(image: "LeoSassy", line: "Last call. No pressure. (Pressure.)", deco: .sweat)
        }
        if hour >= MLDay.lateHour {
            let line = entry.streak.map { "Your \($0)-day streak is sweating." } ?? "The lesson is still waiting. Patiently."
            return MLLook(image: "LeoRain", line: line, deco: .sweat)
        }
        if hour >= MLDay.eveningHour {
            let line = entry.streak != nil ? "Don’t let the streak slip tonight." : "Still time for today’s lesson."
            return MLLook(image: "LeoRain", line: line, deco: .none)
        }
        return MLLook(image: "LeoWaving", line: pick(ready, date), deco: .none)
    }
}

/// Little extras around Leo's head: sweat drops, sleep, sparkles or a surprise mark.
struct MLDecoration: View {
    let deco: MLDeco

    var body: some View {
        ZStack {
            switch deco {
            case .sweat:
                Image(systemName: "drop.fill").font(.system(size: 11, weight: .bold))
                    .foregroundStyle(MLColor.sweat).offset(x: -40, y: -8).rotationEffect(.degrees(-15))
                Image(systemName: "drop.fill").font(.system(size: 8, weight: .bold))
                    .foregroundStyle(MLColor.sweat).offset(x: 38, y: -18)
            case .sleep:
                Text("z").font(.system(size: 11, weight: .black, design: .rounded))
                    .foregroundStyle(Color.white).offset(x: 34, y: -14)
                Text("z").font(.system(size: 15, weight: .black, design: .rounded))
                    .foregroundStyle(Color.white).offset(x: 44, y: -28)
            case .sparkle:
                Image(systemName: "sparkle").font(.system(size: 12, weight: .bold))
                    .foregroundStyle(MLColor.sparkle).offset(x: -42, y: -16)
                Image(systemName: "sparkle").font(.system(size: 9, weight: .bold))
                    .foregroundStyle(MLColor.sparkle).offset(x: 42, y: -24)
            case .alert:
                Text("!").font(.system(size: 16, weight: .black, design: .rounded))
                    .foregroundStyle(MLColor.sparkle).offset(x: 40, y: -20)
            case .none:
                EmptyView()
            }
        }
        .accessibilityHidden(true)
    }
}

struct LeoWidgetView: View {
    let entry: MLEntry

    var body: some View {
        let look = MLMood.look(for: entry)
        ZStack(alignment: .top) {
            // Leo first, so the card covers his lower half and he peeks over its top edge.
            Button(intent: PokeLeoIntent()) {
                ZStack {
                    Image(look.image)
                        .resizable()
                        .scaledToFit()
                        .frame(height: 86)
                    MLDecoration(deco: look.deco)
                }
                .id(look.image)
                .transition(.scale(scale: 0.85).combined(with: .opacity))
            }
            .buttonStyle(.plain)
            .padding(.top, 2)
            .accessibilityLabel("Poke Leo")

            MLChunky(radius: 20, depth: 3) {
                VStack(spacing: 6) {
                    Text(look.line)
                        .font(.system(size: 15, weight: .black, design: .rounded))
                        .foregroundStyle(MLColor.textPrimary)
                        .multilineTextAlignment(.center)
                        .lineLimit(3)
                        .minimumScaleFactor(0.75)
                        .contentTransition(.opacity)
                    if let streak = entry.streak {
                        MLFlameBadge(streak: streak)
                    }
                }
                .padding(.horizontal, 8)
                .padding(.vertical, 8)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
            .padding(.top, 58)
        }
        .padding(9)
        .widgetURL(MLStore.homeURL)
        .containerBackground(for: .widget) { MLFrame() }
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
        .contentMarginsDisabled()
    }
}

// MARK: - Today's path

struct MLStep: Identifiable {
    let id: String
    let name: String
    let detail: String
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
                   done: lesson, next: !lesson),
            MLStep(id: "arena", name: "Daily Arena",
                   detail: arena ? "Done" : (lesson ? "Your move" : "After the lesson"),
                   done: arena, next: lesson && !arena),
            MLStep(id: "case", name: "Deep Case",
                   detail: casesFinished ? "Done" : "\(cases) of \(total) solved",
                   done: casesFinished, next: lesson && arena && !casesFinished),
        ]
    }

    static func doneCount(for entry: MLEntry) -> Int {
        steps(for: entry).filter(\.done).count
    }
}

struct MLStepRow: View {
    let step: MLStep

    var body: some View {
        HStack(spacing: 7) {
            ZStack {
                Circle().fill(step.done ? MLColor.accentFill : MLColor.accentMedium)
                if step.done {
                    Image(systemName: "checkmark").font(.system(size: 9, weight: .black)).foregroundStyle(Color.white)
                } else if step.next {
                    Image(systemName: "play.fill").font(.system(size: 8, weight: .black)).foregroundStyle(MLColor.accent)
                }
            }
            .frame(width: 20, height: 20)
            .widgetAccentable()

            VStack(alignment: .leading, spacing: 0) {
                Text(step.name)
                    .font(.system(size: 12.5, weight: .black, design: .rounded))
                    .foregroundStyle(MLColor.textPrimary)
                    .lineLimit(1)
                Text(step.detail)
                    .font(.system(size: 10, weight: .bold, design: .rounded))
                    .foregroundStyle(step.next ? MLColor.flame : MLColor.textSecondary)
                    .lineLimit(1)
                    .contentTransition(.opacity)
            }
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 8)
        .padding(.vertical, 5)
        .background {
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .fill(MLColor.face)
                .opacity(step.next ? 1 : (step.done ? 0.9 : 0.72))
            if step.next {
                RoundedRectangle(cornerRadius: 12, style: .continuous)
                    .strokeBorder(MLColor.flame, lineWidth: 2)
            }
        }
        .accessibilityElement(children: .combine)
    }
}

struct TodayPathView: View {
    let entry: MLEntry

    var body: some View {
        let done = MLPath.doneCount(for: entry)
        VStack(alignment: .leading, spacing: 5) {
            HStack(alignment: .firstTextBaseline) {
                Text(done == 3 ? "Legend." : "Today’s path")
                    .font(.system(size: 14, weight: .black, design: .rounded))
                    .foregroundStyle(Color.white)
                    .contentTransition(.opacity)
                Spacer(minLength: 0)
                if entry.signedIn {
                    Text("\(done)/3")
                        .font(.system(size: 12, weight: .black, design: .rounded))
                        .foregroundStyle(Color.white.opacity(0.85))
                        .contentTransition(.numericText(value: Double(done)))
                        .accessibilityLabel("\(done) of 3 done")
                }
            }
            .padding(.horizontal, 3)

            if entry.signedIn {
                ForEach(MLPath.steps(for: entry)) { step in
                    MLStepRow(step: step)
                }
            } else {
                MLChunky(radius: 16, depth: 3) {
                    Text("Open MarketLingo to see today’s steps.")
                        .font(.system(size: 14, weight: .black, design: .rounded))
                        .foregroundStyle(MLColor.textPrimary)
                        .padding(10)
                        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                }
            }
            Spacer(minLength: 0)
        }
        .padding(10)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .widgetURL(MLStore.homeURL)
        .containerBackground(for: .widget) { MLFrame() }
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
        .contentMarginsDisabled()
    }
}

// MARK: - Flip card

struct FlipCardView: View {
    let entry: MLEntry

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

    var body: some View {
        ZStack(alignment: .bottomLeading) {
            // The card sits on the right; Leo leans on its left edge, drawn on top of it.
            MLChunky(radius: 20, depth: 3) {
                Group {
                    if let term = entry.term {
                        if entry.termFlipped {
                            back(term).transition(.push(from: .trailing))
                        } else {
                            front(term).transition(.push(from: .leading))
                        }
                    } else {
                        empty
                    }
                }
                .padding(.leading, 40)
                .padding([.trailing, .top, .bottom], 11)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            }
            .padding(.leading, 66)

            Image(entry.termFlipped ? "LeoThinking" : "LeoReading")
                .resizable()
                .scaledToFit()
                .frame(height: 112)
                .padding(.bottom, 2)
                .accessibilityHidden(true)
        }
        .padding(9)
        .widgetURL(MLStore.homeURL)
        .containerBackground(for: .widget) { MLFrame() }
    }

    private var header: some View {
        HStack(spacing: 6) {
            MLTag(text: "Term of the day")
            Spacer(minLength: 0)
            if entry.termsSeen > 0 {
                Text("\(entry.termsSeen) today")
                    .font(.system(size: 10.5, weight: .bold, design: .rounded))
                    .foregroundStyle(MLColor.textSecondary)
                    .contentTransition(.numericText(value: Double(entry.termsSeen)))
            }
        }
    }

    private func front(_ term: MLTerm) -> some View {
        VStack(alignment: .leading, spacing: 3) {
            header
            Text(term.term)
                .font(.system(size: 26, weight: .black, design: .rounded))
                .foregroundStyle(MLColor.textPrimary)
                .lineLimit(1)
                .minimumScaleFactor(0.5)
                .invalidatableContent()
            Text(FlipCardView.prompt(for: term))
                .font(.system(size: 12, weight: .bold, design: .rounded))
                .foregroundStyle(MLColor.textSecondary)
                .lineLimit(2)
            Spacer(minLength: 0)
            Button(intent: FlipTermIntent()) {
                MLButtonLabel(title: "Flip", icon: "arrow.triangle.2.circlepath")
                    .frame(width: 110)
            }
            .buttonStyle(.plain)
        }
    }

    private func back(_ term: MLTerm) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            MLTag(text: term.term)
            Text(term.definition)
                .font(.system(size: 13.5, weight: .bold, design: .rounded))
                .foregroundStyle(MLColor.textPrimary)
                .lineLimit(4)
                .minimumScaleFactor(0.7)
                .frame(maxWidth: .infinity, alignment: .leading)
                .invalidatableContent()
            Spacer(minLength: 0)
            HStack(spacing: 8) {
                Button(intent: AgainTermIntent()) {
                    MLButtonLabel(title: "Not yet", filled: false)
                }
                .buttonStyle(.plain)
                Button(intent: GotItTermIntent()) {
                    MLButtonLabel(title: "Knew it")
                }
                .buttonStyle(.plain)
            }
        }
    }

    private var empty: some View {
        VStack(alignment: .leading, spacing: 6) {
            header
            Text("No terms yet. Open the app, I’ll wait.")
                .font(.system(size: 15, weight: .black, design: .rounded))
                .foregroundStyle(MLColor.textPrimary)
            Spacer(minLength: 0)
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
        .contentMarginsDisabled()
    }
}
