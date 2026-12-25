import SwiftUI
import WidgetKit
@main struct Film: App { var body: some Scene { WindowGroup { Color(red: 0.96, green: 0.94, blue: 1).ignoresSafeArea().onAppear { WidgetCenter.shared.reloadAllTimelines() } } } }
