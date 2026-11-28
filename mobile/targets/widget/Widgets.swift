import AppIntents
import SwiftUI
import WidgetKit

// MARK: - Leo

struct MLLook {
    let image: String
    let line: String
    let background: Color
    let text: Color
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
                          background: MLColor.surface, text: Color.primary, imageHeight: 100)
        }
        if entry.lessonDone {
            if entry.poked {
                let pick = donePokes[max(0, entry.pokeCount - 1) % donePokes.count]
                return MLLook(image: pick.image, line: pick.line,
                              background: MLColor.purple, text: Color.white, imageHeight: 100)
            }
            return MLLook(image: "LeoCelebrating", line: "Today’s done. Your streak is safe.",
                          background: MLColor.purple, text: Color.white, imageHeight: 100)
        }
        if entry.poked {
            let pick = pokes[max(0, entry.pokeCount - 1) % pokes.count]
            return MLLook(image: pick.image, line: pick.line,
                          background: MLColor.surface, text: Color.primary, imageHeight: 100)
        }
        let hour = MLDay.hour(entry.date)
        if hour < MLDay.wakeHour {
            return MLLook(image: "LeoSleeping", line: "Wake me when you’re ready.",
                          background: MLColor.night, text: Color.white, imageHeight: 72)
        }
        if hour >= MLDay.eveningHour {
            let line = entry.streak != nil ? "Don’t let the streak slip tonight." : "Still time for today’s lesson."
            return MLLook(image: "LeoRain", line: line,
                          background: MLColor.dusk, text: MLColor.ink, imageHeight: 98)
        }
        return MLLook(image: "LeoWaving", line: "Today’s lesson is ready.",
                      background: MLColor.surface, text: Color.primary, imageHeight: 100)
    }
}

struct MLStreakPill: View {
    let streak: Int

    var body: some View {
        HStack(spacing: 4) {
            Image(systemName: "flame.fill")
                .font(.system(size: 12, weight: .bold))
                .foregroundStyle(MLColor.orange)
            Text("\(streak)")
                .font(.system(size: 14, weight: .heavy, design: .rounded))
                .foregroundStyle(MLColor.ink)
        }
        .padding(.horizontal, 9)
        .padding(.vertical, 4)
        .background(Color.white, in: Capsule())
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(streak) day streak")
    }
}

struct LeoWidgetView: View {
    let entry: MLEntry

    var body: some View {
        let look = MLMood.look(for: entry)
        ZStack(alignment: .bottomTrailing) {
            VStack(alignment: .leading, spacing: 8) {
                if let streak = entry.streak {
                    MLStreakPill(streak: streak)
                }
                Text(look.line)
                    .font(.system(size: 15, weight: .bold, design: .rounded))
                    .foregroundStyle(look.text)
                    .lineLimit(4)
                    .minimumScaleFactor(0.8)
                    .frame(maxWidth: 92, alignment: .leading)
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)

            Button(intent: PokeLeoIntent()) {
                Image(look.image)
                    .resizable()
                    .scaledToFit()
                    .frame(height: look.imageHeight)
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Poke Leo")
        }
        .widgetURL(MLStore.homeURL)
        .containerBackground(for: .widget) { look.background }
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
}

struct MLStepRow: View {
    let step: MLStep

    var body: some View {
        HStack(spacing: 8) {
            ZStack {
                Circle().stroke(Color.gray.opacity(0.25), lineWidth: 3)
                Circle()
                    .trim(from: 0, to: step.fraction)
                    .stroke(step.done ? MLColor.green : MLColor.purple,
                            style: StrokeStyle(lineWidth: 3, lineCap: .round))
                    .rotationEffect(.degrees(-90))
                if step.done {
                    Image(systemName: "checkmark")
                        .font(.system(size: 9, weight: .heavy))
                        .foregroundStyle(MLColor.green)
                }
            }
            .frame(width: 22, height: 22)

            VStack(alignment: .leading, spacing: 0) {
                Text(step.name)
                    .font(.system(size: 13, weight: .heavy, design: .rounded))
                    .foregroundStyle(Color.primary)
                    .lineLimit(1)
                Text(step.detail)
                    .font(.system(size: 10.5, weight: .bold, design: .rounded))
                    .foregroundStyle(step.next ? MLColor.purple : Color.secondary)
                    .lineLimit(1)
            }
            Spacer(minLength: 0)
        }
        .padding(.vertical, 4)
        .padding(.horizontal, 6)
        .background(step.next ? MLColor.purple.opacity(0.12) : Color.clear,
                    in: RoundedRectangle(cornerRadius: 12, style: .continuous))
        .accessibilityElement(children: .combine)
    }
}

struct TodayPathView: View {
    let entry: MLEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text("Today’s path")
                .font(.system(size: 12, weight: .heavy, design: .rounded))
                .foregroundStyle(Color.secondary)
                .padding(.leading, 6)
            if entry.signedIn {
                ForEach(MLPath.steps(for: entry)) { step in
                    MLStepRow(step: step)
                }
            } else {
                Text("Open MarketLingo to see today’s steps.")
                    .font(.system(size: 14, weight: .bold, design: .rounded))
                    .foregroundStyle(Color.primary)
                    .padding(.leading, 6)
            }
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .widgetURL(MLStore.homeURL)
        .containerBackground(for: .widget) { MLColor.surface }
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
            .foregroundStyle(filled ? Color.white : MLColor.purple)
            .lineLimit(1)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 8)
            .background(filled ? MLColor.purple : MLColor.purple.opacity(0.12), in: Capsule())
    }
}

struct FlipCardView: View {
    let entry: MLEntry

    var body: some View {
        Group {
            if let term = entry.term {
                if entry.termFlipped {
                    back(term)
                } else {
                    front(term)
                }
            } else {
                empty
            }
        }
        .containerBackground(for: .widget) { MLColor.surface }
    }

    private var header: some View {
        HStack {
            Text("Term of the day")
                .font(.system(size: 12, weight: .heavy, design: .rounded))
                .foregroundStyle(Color.secondary)
            Spacer(minLength: 0)
            if entry.termsSeen > 0 {
                Text("\(entry.termsSeen) today")
                    .font(.system(size: 11, weight: .bold, design: .rounded))
                    .foregroundStyle(Color.secondary)
            }
        }
    }

    private func front(_ term: MLTerm) -> some View {
        HStack(alignment: .bottom, spacing: 8) {
            VStack(alignment: .leading, spacing: 4) {
                header
                Text(term.term)
                    .font(.system(size: 30, weight: .black, design: .rounded))
                    .foregroundStyle(Color.primary)
                    .lineLimit(2)
                    .minimumScaleFactor(0.55)
                Text("Do you remember what it means?")
                    .font(.system(size: 13, weight: .semibold, design: .rounded))
                    .foregroundStyle(Color.secondary)
                    .lineLimit(2)
                Spacer(minLength: 0)
                Button(intent: FlipTermIntent()) {
                    Text("Flip")
                        .font(.system(size: 14, weight: .heavy, design: .rounded))
                        .foregroundStyle(Color.white)
                        .padding(.horizontal, 22)
                        .padding(.vertical, 8)
                        .background(MLColor.purple, in: Capsule())
                }
                .buttonStyle(.plain)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)

            Image("LeoReading")
                .resizable()
                .scaledToFit()
                .frame(height: 104)
                .accessibilityHidden(true)
        }
    }

    private func back(_ term: MLTerm) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(term.term)
                .font(.system(size: 12, weight: .heavy, design: .rounded))
                .foregroundStyle(MLColor.purple)
                .lineLimit(1)
            Text(term.definition)
                .font(.system(size: 15, weight: .bold, design: .rounded))
                .foregroundStyle(Color.primary)
                .lineLimit(4)
                .minimumScaleFactor(0.7)
                .frame(maxWidth: .infinity, alignment: .leading)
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
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    private var empty: some View {
        HStack(alignment: .bottom, spacing: 8) {
            VStack(alignment: .leading, spacing: 6) {
                Text("Term of the day")
                    .font(.system(size: 12, weight: .heavy, design: .rounded))
                    .foregroundStyle(Color.secondary)
                Text("Open MarketLingo to load today’s terms.")
                    .font(.system(size: 16, weight: .bold, design: .rounded))
                    .foregroundStyle(Color.primary)
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            Image("LeoReading")
                .resizable()
                .scaledToFit()
                .frame(height: 104)
                .accessibilityHidden(true)
        }
        .widgetURL(MLStore.homeURL)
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
