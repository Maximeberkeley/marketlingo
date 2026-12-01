import AppIntents
import SwiftUI
import WidgetKit

// All three widgets share the night-violet scene from the app's lesson-complete screen: a deep gradient,
// a soft glow where the eye should go, a few gold sparkles, gold for what was earned, violet for what's next.
// WidgetKit draws still frames, so the "motion" is the system's own transitions between entries: Leo pops,
// numbers roll and the flip card pushes over when a button is tapped or the timeline moves on.

// MARK: - Shared look

struct MLSparkles: View {
    static let points: [(x: CGFloat, y: CGFloat, size: CGFloat, alpha: Double)] = [
        (0.12, 0.16, 9, 0.75), (0.86, 0.10, 7, 0.55), (0.62, 0.30, 5, 0.45), (0.08, 0.72, 6, 0.4), (0.94, 0.58, 8, 0.5),
    ]

    var body: some View {
        GeometryReader { geo in
            ForEach(Array(MLSparkles.points.enumerated()), id: \.offset) { _, p in
                Image(systemName: "sparkle")
                    .font(.system(size: p.size, weight: .bold))
                    .foregroundStyle(MLColor.goldSoft.opacity(p.alpha))
                    .position(x: geo.size.width * p.x, y: geo.size.height * p.y)
            }
        }
        .accessibilityHidden(true)
    }
}

/// The widget background: night gradient, a glow at `center`, an optional warm core, sparkles.
struct MLNight: View {
    var glow: Color = MLColor.violet
    var center: UnitPoint = .bottomTrailing
    var radius: CGFloat = 150
    var warm = false
    var sparkles = true

    var body: some View {
        ZStack {
            LinearGradient(colors: [MLColor.night0, MLColor.night1, MLColor.night2],
                           startPoint: .topLeading, endPoint: .bottomTrailing)
            RadialGradient(colors: [glow.opacity(0.6), glow.opacity(0.18), glow.opacity(0)],
                           center: center, startRadius: 0, endRadius: radius)
            if warm {
                RadialGradient(colors: [MLColor.goldSoft.opacity(0.42), MLColor.gold.opacity(0)],
                               center: center, startRadius: 0, endRadius: radius * 0.55)
            }
            if sparkles { MLSparkles() }
        }
    }
}

/// A soft halo to sit behind Leo.
struct MLHalo: View {
    let color: Color
    let size: CGFloat

    var body: some View {
        Circle()
            .fill(RadialGradient(colors: [color.opacity(0.55), color.opacity(0.2), color.opacity(0)],
                                 center: .center, startRadius: 0, endRadius: size / 2))
            .frame(width: size, height: size)
            .accessibilityHidden(true)
    }
}

struct MLStreakPill: View {
    let streak: Int
    var glowing = false

    var body: some View {
        HStack(spacing: 4) {
            Image(systemName: "flame.fill")
                .font(.system(size: 11, weight: .bold))
                .foregroundStyle(MLColor.ember)
                .shadow(color: MLColor.ember.opacity(glowing ? 0.9 : 0.4), radius: glowing ? 6 : 3)
            Text("\(streak)")
                .font(.system(size: 14, weight: .heavy, design: .rounded))
                .foregroundStyle(Color.white)
                .contentTransition(.numericText(value: Double(streak)))
        }
        .padding(.horizontal, 9)
        .padding(.vertical, 4)
        .background(Color.white.opacity(0.1), in: Capsule())
        .overlay(Capsule().strokeBorder(MLColor.goldSoft.opacity(glowing ? 0.6 : 0.3), lineWidth: 1))
        .widgetAccentable()
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(streak) day streak")
    }
}

// MARK: - Leo

struct MLLook {
    let image: String
    let line: String
    let glow: Color
    let warm: Bool
    let urgent: Bool
    let imageHeight: CGFloat
}

enum MLMood {
    /// Lines Leo cycles through when tapped before today's lesson is done.
    static let pokes: [(image: String, line: String)] = [
        ("LeoSassy", "Still here? I’m waiting."),
        ("LeoThinking", "Five minutes. That’s all."),
        ("LeoJumping", "Okay, okay. Let’s go!"),
    ]

    /// And once it is done.
    static let donePokes: [(image: String, line: String)] = [
        ("LeoWaving", "See you tomorrow."),
        ("LeoJumping", "Nice work today."),
    ]

    static func look(for entry: MLEntry) -> MLLook {
        guard entry.signedIn else {
            return MLLook(image: "LeoWaving", line: "Open MarketLingo to start.",
                          glow: MLColor.violet, warm: false, urgent: false, imageHeight: 92)
        }
        if entry.lessonDone {
            if entry.poked {
                let pick = donePokes[max(0, entry.pokeCount - 1) % donePokes.count]
                return MLLook(image: pick.image, line: pick.line,
                              glow: MLColor.gold, warm: true, urgent: false, imageHeight: 92)
            }
            return MLLook(image: "LeoCelebrating", line: "Today’s done. Your streak is safe.",
                          glow: MLColor.gold, warm: true, urgent: false, imageHeight: 92)
        }
        if entry.poked {
            let pick = pokes[max(0, entry.pokeCount - 1) % pokes.count]
            return MLLook(image: pick.image, line: pick.line,
                          glow: MLColor.violet, warm: false, urgent: false, imageHeight: 92)
        }
        let hour = MLDay.hour(entry.date)
        if hour < MLDay.wakeHour {
            return MLLook(image: "LeoSleeping", line: "Wake me when you’re ready.",
                          glow: MLColor.lavender, warm: false, urgent: false, imageHeight: 68)
        }
        if hour >= MLDay.eveningHour {
            let line = entry.streak != nil ? "Don’t let the streak slip tonight." : "Still time for today’s lesson."
            return MLLook(image: "LeoRain", line: line,
                          glow: MLColor.ember, warm: false, urgent: true, imageHeight: 90)
        }
        return MLLook(image: "LeoWaving", line: "Today’s lesson is ready.",
                      glow: MLColor.violet, warm: false, urgent: false, imageHeight: 92)
    }
}

struct LeoWidgetView: View {
    let entry: MLEntry

    var body: some View {
        let look = MLMood.look(for: entry)
        ZStack(alignment: .bottomTrailing) {
            VStack(alignment: .leading, spacing: 8) {
                HStack(spacing: 6) {
                    if let streak = entry.streak {
                        MLStreakPill(streak: streak, glowing: look.urgent || entry.lessonDone)
                    }
                    if entry.lessonDone {
                        Image(systemName: "checkmark.seal.fill")
                            .font(.system(size: 15, weight: .bold))
                            .foregroundStyle(MLColor.gold)
                            .shadow(color: MLColor.gold.opacity(0.8), radius: 5)
                            .widgetAccentable()
                            .accessibilityLabel("Today’s lesson done")
                    }
                }
                Text(look.line)
                    .font(.system(size: 15, weight: .bold, design: .rounded))
                    .foregroundStyle(Color.white)
                    .lineLimit(4)
                    .minimumScaleFactor(0.75)
                    .frame(maxWidth: 88, alignment: .leading)
                    .contentTransition(.opacity)
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)

            Button(intent: PokeLeoIntent()) {
                ZStack {
                    MLHalo(color: look.glow, size: look.imageHeight * 1.5)
                    Image(look.image)
                        .resizable()
                        .scaledToFit()
                        .frame(height: look.imageHeight)
                        .shadow(color: look.glow.opacity(0.55), radius: 10)
                }
                .id(look.image)
                .transition(.scale(scale: 0.8).combined(with: .opacity))
            }
            .buttonStyle(.plain)
            .padding(.trailing, -10)
            .padding(.bottom, -8)
            .accessibilityLabel("Poke Leo")
        }
        .widgetURL(MLStore.homeURL)
        .containerBackground(for: .widget) {
            MLNight(glow: look.glow, center: .bottomTrailing, radius: 150, warm: look.warm)
        }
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
            MLStep(id: "lesson", name: "Lesson", detail: lesson ? "Done" : "Start here",
                   fraction: lesson ? 1 : 0, done: lesson, next: !lesson),
            MLStep(id: "arena", name: "Daily Arena",
                   detail: arena ? "Done" : (lesson ? "Up next" : "After the lesson"),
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
                Circle()
                    .fill(MLColor.gold)
                    .shadow(color: MLColor.gold.opacity(0.75), radius: 5)
                Image(systemName: "checkmark")
                    .font(.system(size: 9, weight: .black))
                    .foregroundStyle(MLColor.night0)
            } else {
                Circle().stroke(Color.white.opacity(0.16), lineWidth: 3)
                Circle()
                    .trim(from: 0, to: step.fraction)
                    .stroke(MLColor.violet, style: StrokeStyle(lineWidth: 3, lineCap: .round))
                    .rotationEffect(.degrees(-90))
                if step.next {
                    Circle()
                        .fill(MLColor.violet)
                        .frame(width: 7, height: 7)
                        .shadow(color: MLColor.violet, radius: 4)
                }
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
                    .font(.system(size: 13, weight: .heavy, design: .rounded))
                    .foregroundStyle(step.done ? Color.white.opacity(0.7) : Color.white)
                    .lineLimit(1)
                Text(step.detail)
                    .font(.system(size: 10.5, weight: .bold, design: .rounded))
                    .foregroundStyle(step.done ? MLColor.goldSoft : (step.next ? MLColor.lavender : MLColor.muted))
                    .lineLimit(1)
                    .contentTransition(.opacity)
            }
            Spacer(minLength: 0)
        }
        .padding(.vertical, 4)
        .padding(.horizontal, 6)
        .background {
            if step.next {
                RoundedRectangle(cornerRadius: 12, style: .continuous)
                    .fill(MLColor.violet.opacity(0.22))
                    .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous)
                        .strokeBorder(MLColor.violet.opacity(0.55), lineWidth: 1))
                    .shadow(color: MLColor.violet.opacity(0.5), radius: 6)
            }
        }
        .accessibilityElement(children: .combine)
    }
}

struct TodayPathView: View {
    let entry: MLEntry

    var body: some View {
        let done = MLPath.doneCount(for: entry)
        VStack(alignment: .leading, spacing: 4) {
            HStack(alignment: .firstTextBaseline) {
                Text(done == 3 ? "All done today" : "Today’s path")
                    .font(.system(size: 12, weight: .heavy, design: .rounded))
                    .foregroundStyle(done == 3 ? MLColor.goldSoft : MLColor.lavender)
                    .contentTransition(.opacity)
                Spacer(minLength: 0)
                if entry.signedIn {
                    Text("\(done)/3")
                        .font(.system(size: 13, weight: .black, design: .rounded))
                        .foregroundStyle(MLColor.gold)
                        .shadow(color: MLColor.gold.opacity(0.6), radius: 4)
                        .contentTransition(.numericText(value: Double(done)))
                        .widgetAccentable()
                        .accessibilityLabel("\(done) of 3 done")
                }
            }
            .padding(.horizontal, 6)

            if entry.signedIn {
                ForEach(MLPath.steps(for: entry)) { step in
                    MLStepRow(step: step)
                }
            } else {
                Text("Open MarketLingo to see today’s steps.")
                    .font(.system(size: 14, weight: .bold, design: .rounded))
                    .foregroundStyle(Color.white)
                    .padding(.horizontal, 6)
            }
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .widgetURL(MLStore.homeURL)
        .containerBackground(for: .widget) {
            MLNight(glow: done == 3 ? MLColor.gold : MLColor.violet, center: .topTrailing, radius: 170,
                    warm: done == 3, sparkles: false)
        }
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
            .font(.system(size: 14, weight: .heavy, design: .rounded))
            .foregroundStyle(filled ? MLColor.night0 : Color.white)
            .lineLimit(1)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 8)
            .background {
                if filled {
                    Capsule().fill(MLColor.gold).shadow(color: MLColor.gold.opacity(0.6), radius: 6)
                } else {
                    Capsule().fill(Color.white.opacity(0.1))
                        .overlay(Capsule().strokeBorder(MLColor.lavender.opacity(0.35), lineWidth: 1))
                }
            }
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
        .containerBackground(for: .widget) {
            MLNight(glow: entry.termFlipped ? MLColor.gold : MLColor.violet,
                    center: entry.termFlipped ? .topLeading : .trailing, radius: 220)
        }
    }

    private var header: some View {
        HStack(spacing: 5) {
            Image(systemName: "sparkle")
                .font(.system(size: 10, weight: .bold))
                .foregroundStyle(MLColor.gold)
            Text("Term of the day")
                .font(.system(size: 12, weight: .heavy, design: .rounded))
                .foregroundStyle(MLColor.lavender)
            Spacer(minLength: 0)
            if entry.termsSeen > 0 {
                Text("\(entry.termsSeen) today")
                    .font(.system(size: 11, weight: .bold, design: .rounded))
                    .foregroundStyle(MLColor.goldSoft)
                    .contentTransition(.numericText(value: Double(entry.termsSeen)))
            }
        }
    }

    private var leo: some View {
        ZStack {
            MLHalo(color: MLColor.violet, size: 150)
            Image("LeoReading")
                .resizable()
                .scaledToFit()
                .frame(height: 104)
                .shadow(color: MLColor.violet.opacity(0.6), radius: 10)
        }
        .frame(width: 112)
        .accessibilityHidden(true)
    }

    private func front(_ term: MLTerm) -> some View {
        HStack(alignment: .bottom, spacing: 8) {
            VStack(alignment: .leading, spacing: 4) {
                header
                Text(term.term)
                    .font(.system(size: 30, weight: .black, design: .rounded))
                    .foregroundStyle(Color.white)
                    .shadow(color: MLColor.violet.opacity(0.7), radius: 8)
                    .lineLimit(2)
                    .minimumScaleFactor(0.55)
                    .invalidatableContent()
                Text("Do you remember what it means?")
                    .font(.system(size: 13, weight: .semibold, design: .rounded))
                    .foregroundStyle(MLColor.muted)
                    .lineLimit(2)
                Spacer(minLength: 0)
                Button(intent: FlipTermIntent()) {
                    HStack(spacing: 6) {
                        Image(systemName: "arrow.triangle.2.circlepath")
                            .font(.system(size: 12, weight: .black))
                        Text("Flip")
                            .font(.system(size: 14, weight: .heavy, design: .rounded))
                    }
                    .foregroundStyle(MLColor.night0)
                    .padding(.horizontal, 20)
                    .padding(.vertical, 8)
                    .background(Capsule().fill(MLColor.gold).shadow(color: MLColor.gold.opacity(0.65), radius: 7))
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
            HStack(spacing: 5) {
                Image(systemName: "sparkle")
                    .font(.system(size: 10, weight: .bold))
                    .foregroundStyle(MLColor.gold)
                Text(term.term)
                    .font(.system(size: 12, weight: .heavy, design: .rounded))
                    .foregroundStyle(MLColor.goldSoft)
                    .lineLimit(1)
            }
            Text(term.definition)
                .font(.system(size: 15, weight: .bold, design: .rounded))
                .foregroundStyle(Color.white)
                .lineLimit(4)
                .minimumScaleFactor(0.7)
                .frame(maxWidth: .infinity, alignment: .leading)
                .invalidatableContent()
            Spacer(minLength: 0)
            HStack(spacing: 10) {
                Button(intent: AgainTermIntent()) {
                    MLPillLabel(title: "Again later", filled: false)
                }
                .buttonStyle(.plain)
                Button(intent: GotItTermIntent()) {
                    MLPillLabel(title: "Got it", filled: true)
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
                Text("Open MarketLingo to load today’s terms.")
                    .font(.system(size: 16, weight: .bold, design: .rounded))
                    .foregroundStyle(Color.white)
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
