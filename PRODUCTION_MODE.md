# Production Mode Configuration

This document describes the production mode feature that locks down customizable settings for secure, stable deployments.

## Overview

Production mode disables user configuration of sensitive settings like API keys, provider configurations, and test commands while maintaining full functionality for end users.

## Features Locked in Production Mode

### 🔒 **LLM API Key Configuration**
- Users cannot modify API keys for any provider
- Prevents unauthorized access to LLM services
- Keys must be pre-configured during deployment

### 🔒 **Provider Settings**
- Endpoint configurations are locked
- Provider-specific settings cannot be modified
- Prevents breaking configurations

### 🔒 **Test Commands**
- Debug and test commands are hidden
- Extension test utilities are disabled
- Reduces support burden from misused features

### 🔒 **Advanced Settings**
- Complex configurations are hidden
- Model management is restricted
- Local provider setup is locked

### 🔒 **General Settings Modification**
- Core settings become read-only
- State reset functionality is disabled
- Settings import/export may be restricted

## How to Use

### Development Build (Default)
```bash
# Full access to all settings and features
npm run watch
# or
npm run compile
```

### Production Build
```bash
# Locked-down version for end users
npm run build-production
# or for packaging
npm run package-production
```

### Testing Production Mode in Development
```bash
# Test production restrictions without full build
MIRAI_PRODUCTION=true npm run watch
```

## Environment Variables

- **`MIRAI_PRODUCTION=true`**: Enables production mode
- **`NODE_ENV=production`**: Standard production environment

## Implementation Details

### ProductionConfigService
Located: `src/vs/workbench/contrib/void/common/productionConfig.ts`

The service determines production mode based on:
1. `MIRAI_PRODUCTION` environment variable
2. Built status and development flags
3. Product quality settings

### VoidSettingsService Integration
All setting modification methods check production mode:
- `setSettingOfProvider()`
- `setGlobalSetting()`
- `setModelSelectionOfFeature()`
- `resetState()`

### UI Changes
- Settings title shows "Production Mode" indicator
- Yellow warning banner explains restrictions
- Input fields show lock icons and disabled state
- Placeholders indicate "Locked in production"

### Extension Commands
Test commands are conditionally registered based on `MIRAI_PRODUCTION` environment variable.

## Visual Indicators

### Settings Interface
- **Title**: "Mirai Settings (Production Mode)" with shield icon
- **Warning Banner**: Yellow alert explaining restrictions
- **Locked Inputs**: Disabled fields with lock icons
- **Grayed Sections**: Reduced opacity for inaccessible areas

### User Experience
- Clear visual feedback about restricted access
- Helpful messaging directing users to administrators
- Maintains professional appearance

## Configuration

### Product.json Settings
```json
{
  "productionMode": {
    "lockApiKeys": true,
    "disableTestCommands": true,
    "hideAdvancedSettings": true,
    "readOnlyMode": false
  }
}
```

### Feature Flags
The `IProductionFeatures` interface controls:
- `allowLLMKeyConfiguration`
- `allowTestCommands`
- `allowProviderConfiguration`
- `allowAdvancedSettings`
- `allowLocalProviders`
- `allowModelConfiguration`
- `allowSettingsModification`

## Deployment Scenarios

### Enterprise Deployment
- Pre-configure all API keys during installation
- Deploy using production build scripts
- Users get fully functional editor without configuration access

### SaaS/Hosted Environment
- Administrator manages all LLM connections
- Users focus on coding without infrastructure concerns
- Reduced support tickets from configuration issues

### Educational/Institutional Use
- IT department controls API access and costs
- Students use editor without modifying settings
- Consistent experience across all machines

## Benefits

### Security
- API keys cannot be modified by end users
- Sensitive configurations are protected
- Audit trail for administrative changes

### Stability
- Users cannot break functionality with bad configs
- Consistent experience across deployments
- Reduced troubleshooting overhead

### Cost Control
- Administrators control LLM API usage
- Users cannot add unauthorized providers
- Predictable service costs

### Support Efficiency
- Fewer configuration-related issues
- Standardized environment for troubleshooting
- Focus support on actual product usage

## Development Notes

### Adding New Restricted Features
1. Add feature flag to `IProductionFeatures`
2. Update `ProductionConfigService` default values
3. Check permission in relevant service methods
4. Update UI to show locked state

### Testing Production Mode
1. Set `MIRAI_PRODUCTION=true` environment variable
2. Verify settings are locked in UI
3. Test that service methods reject changes
4. Confirm test commands are hidden

### Debugging
- Check browser console for production mode warnings
- Verify environment variables are set correctly
- Use development tools to inspect service state

## Future Enhancements

### Planned Features
- Role-based access control
- Partial configuration access
- Administrator override mechanisms
- Audit logging for settings changes
- Remote configuration management

### Extension Points
- Custom feature flag configurations
- Plugin-specific production restrictions
- Dynamic permission updates
- Integration with enterprise auth systems

## Troubleshooting

### Settings Still Editable
- Verify `MIRAI_PRODUCTION=true` environment variable
- Check product quality settings
- Ensure built/development flags are correct

### UI Not Showing Locked State
- Confirm React hooks are properly integrated
- Check browser console for errors
- Verify service registration

### Build Issues
- Install `cross-env` dependency: `npm install`
- Verify build scripts in package.json
- Check for TypeScript compilation errors

## Migration Guide

### From Development to Production
1. Pre-configure all required settings in development
2. Export settings configuration
3. Deploy with production build scripts
4. Verify all functionality works with locked settings

### Rollback Procedure
1. Switch to development build scripts
2. Re-enable configuration access
3. Update settings as needed
4. Test thoroughly before deployment
