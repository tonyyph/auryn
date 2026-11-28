import ExpoModulesCore
import GameKit

/**
 * Minimal Game Center bridge: sign in, submit scores, show the leaderboards.
 * Everything fails soft: when Game Center is unavailable or the player declines, calls
 * resolve to false and the game carries on.
 */
public class AurynGameCenterModule: Module {
  private var pendingAuth: [Promise] = []
  private var authStarted = false
  /** The handler has reported a final state at least once: later calls answer at once. */
  private var authSettled = false

  public func definition() -> ModuleDefinition {
    Name("AurynGameCenter")

    Function("isAuthenticated") { () -> Bool in
      GKLocalPlayer.local.isAuthenticated
    }

    // Resolves true once signed in, false if the player cancels or Game Center is off.
    AsyncFunction("authenticate") { (promise: Promise) in
      if GKLocalPlayer.local.isAuthenticated {
        promise.resolve(true)
        return
      }
      if self.authSettled {
        promise.resolve(false)
        return
      }
      self.pendingAuth.append(promise)
      if self.authStarted { return }
      self.authStarted = true
      // The handler can fire more than once (sign-in sheet, then result); settle on each final state.
      GKLocalPlayer.local.authenticateHandler = { [weak self] viewController, _ in
        guard let self = self else { return }
        if let vc = viewController {
          self.appContext?.utilities?.currentViewController()?.present(vc, animated: true)
          return
        }
        self.authSettled = true
        let ok = GKLocalPlayer.local.isAuthenticated
        let waiting = self.pendingAuth
        self.pendingAuth = []
        waiting.forEach { $0.resolve(ok) }
      }
    }.runOnQueue(.main)

    AsyncFunction("submitScore") { (score: Int, leaderboardIds: [String], promise: Promise) in
      guard GKLocalPlayer.local.isAuthenticated, !leaderboardIds.isEmpty else {
        promise.resolve(false)
        return
      }
      GKLeaderboard.submitScore(score, context: 0, player: GKLocalPlayer.local, leaderboardIDs: leaderboardIds) { error in
        promise.resolve(error == nil)
      }
    }

    AsyncFunction("showLeaderboard") { (leaderboardId: String?, promise: Promise) in
      guard GKLocalPlayer.local.isAuthenticated,
            let presenter = self.appContext?.utilities?.currentViewController() else {
        promise.resolve(false)
        return
      }
      let vc: GKGameCenterViewController
      if let id = leaderboardId {
        vc = GKGameCenterViewController(leaderboardID: id, playerScope: .global, timeScope: .allTime)
      } else {
        vc = GKGameCenterViewController(state: .leaderboards)
      }
      vc.gameCenterDelegate = GameCenterDismisser.shared
      presenter.present(vc, animated: true)
      promise.resolve(true)
    }.runOnQueue(.main)
  }
}

/** Closes the Game Center sheet when the player taps Done. */
final class GameCenterDismisser: NSObject, GKGameCenterControllerDelegate {
  static let shared = GameCenterDismisser()
  func gameCenterViewControllerDidFinish(_ gameCenterViewController: GKGameCenterViewController) {
    gameCenterViewController.dismiss(animated: true)
  }
}
