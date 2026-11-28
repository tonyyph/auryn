Pod::Spec.new do |s|
  s.name           = 'AurynGameCenter'
  s.version        = '1.0.0'
  s.summary        = 'Game Center sign-in, scores and leaderboards for Auryn'
  s.description    = 'Game Center sign-in, scores and leaderboards for Auryn'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = {
    :ios => '16.4'
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'GameKit'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
