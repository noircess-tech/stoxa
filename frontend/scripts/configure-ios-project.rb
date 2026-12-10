require 'xcodeproj'
project = Xcodeproj::Project.open(ARGV.fetch(0))
target = project.targets.find { |t| t.name == 'App' }
abort 'Missing App target' unless target
group = project.main_group.find_subpath('App', false)
abort 'Missing App source group' unless group
file = group.files.find { |f| f.path == 'PrivacyInfo.xcprivacy' } || group.new_file('PrivacyInfo.xcprivacy')
target.resources_build_phase.add_file_reference(file, true)
target.build_configurations.each do |config|
  config.build_settings['CODE_SIGN_ENTITLEMENTS'] = 'App/Stoxa.entitlements'
  config.build_settings['MARKETING_VERSION'] = ARGV.fetch(1)
  config.build_settings['CURRENT_PROJECT_VERSION'] = ARGV.fetch(2)
end
project.save
