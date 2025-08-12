# Review Booster Feature

## Overview
The Review Booster feature enables businesses to create automated campaigns that collect customer reviews via Google Places integration. This feature helps businesses improve their online reputation by streamlining the review collection process.

## User Experience Improvements (Latest Update)
Recent UI improvements have been made to create a more compact and intuitive campaign creation experience:

### 1. Dynamic Business Search Interface
- **Conditional Search Field**: The "Find Your Business" search field is now hidden once a business is selected, reducing visual clutter
- **Smart Deselection**: Users can easily change their business selection using the cross (X) icon on the selected business card
- **Clear Visual Feedback**: Selected business displays in a green success card with all relevant details

### 2. Collapsible Business Details Form
- **Collapsed by Default**: Business details form is now collapsed by default to maintain a clean, compact interface
- **Manual Override**: Users can expand the form using the chevron toggle button to manually edit business information
- **Contextual Help**: Clear indication when form is collapsed with helper text explaining how to expand

### 3. Improved User Flow
The new workflow follows this pattern:
1. User searches for business → Search field visible
2. User selects business → Search field hides, business card appears with X icon
3. Business details auto-filled → Form collapsed by default
4. User can manually edit → Click chevron to expand form

## Backend Integration
The Review Booster integrates with several backend APIs:

### Primary API Endpoints
- `ReviewBoosterService.createReviewCampaign()` - Creates new campaigns
- `ReviewBoosterService.updateReviewCampaign()` - Updates existing campaigns
- `ReviewBoosterService.getReviewCampaigns()` - Fetches campaign list
- `ReviewBoosterService.deleteReviewCampaign()` - Removes campaigns
- `ReviewBoosterService.getCampaignStats()` - Retrieves analytics data

### Google Places Integration
- **Real-time Autocomplete**: Uses Google Places API for business search
- **Business Details Fetching**: Retrieves comprehensive business information
- **Review URL Generation**: Automatically creates Google review URLs
- **Session Token Management**: Optimizes API billing with proper token handling

## Complete Workflow

### Campaign Creation Process
1. **Initial Setup**
   - User navigates to Review Booster → Create Campaign
   - Campaign name input field appears
   - Business search interface loads

2. **Business Selection**
   - User types in search field to find their business
   - Google Places API provides real-time suggestions
   - User selects business from dropdown
   - Search field disappears, selected business card appears
   - Business details auto-populate in collapsed form

3. **Optional Manual Editing**
   - User can click chevron to expand business details form
   - Manual editing available for all auto-filled fields
   - Form validation ensures required fields are completed

4. **Campaign Finalization**
   - User provides campaign name
   - Reviews form data and submits
   - Backend creates campaign with Google review URL
   - Success confirmation and redirect to campaign list

### Data Flow
```
UI Component → Service Function → Backend API → Database
     ↓              ↓               ↓            ↓
CampaignForm → ReviewBoosterService → Django API → PostgreSQL
     ↓              ↓               ↓            ↓
BusinessAuto → Google Places API → Business Details → Form Population
```

## Component Architecture

### Core Components
- **`CampaignForm.tsx`** - Main campaign creation/editing interface
- **`BusinessAutocomplete.tsx`** - Google Places-powered business search
- **`CampaignList.tsx`** - Campaign management dashboard
- **`CampaignDetails.tsx`** - Individual campaign view and analytics

### Supporting Components
- **`PaywallAlert.tsx`** - Plan restriction notifications
- **`UpgradeModal.tsx`** - Subscription upgrade prompts
- **`CampaignStats.tsx`** - Real-time analytics display
- **`QRCodeGenerator.tsx`** - Review link QR codes

### Business Logic (Custom Hooks)
- **`useCampaigns.tsx`** - Campaign CRUD operations and state management
- **`useBusinessAutocomplete.tsx`** - Google Places API integration
- **`useContacts.tsx`** - Contact management for campaigns

## State Management

### Form State Pattern
```typescript
// Campaign form data structure
const [formData, setFormData] = useState<Partial<ReviewCampaignRequest>>({
  name: '',
  business_name: '',
  business_address: '',
  business_website: '',
  review_url: '',
  place_id: '',
  status: ReviewCampaignStatusEnum.ACTIVE,
  test_mode: false
});

// UI state for collapsible sections
const [isBusinessDetailsExpanded, setIsBusinessDetailsExpanded] = useState(false);
```

### Business Selection State
```typescript
const [selectedBusiness, setSelectedBusiness] = useState<any>(null);
const [searchInput, setSearchInput] = useState('');
const [showSuggestions, setShowSuggestions] = useState(false);
```

## Plan Restrictions
- **Enterprise & Pro Plans Only**: Core functionality restricted to paid plans
- **Test Mode Available**: All users can create test campaigns for evaluation
- **Graceful Degradation**: Clear upgrade prompts with test mode alternatives
- **Subscription-Aware Error Handling**: Automatic detection and handling of plan restrictions

## Key Features

### Google Places Integration
- Real-time business search with autocomplete
- Comprehensive business detail fetching
- Automatic review URL generation for Google Maps
- Error handling for API limitations and rate limits

### Campaign Management
- Create, edit, delete, and manage review campaigns
- Real-time campaign statistics and analytics
- Active/paused status management
- Test mode for safe experimentation

### User Experience
- Responsive design for desktop and mobile
- Loading states and error handling
- Form validation with contextual error messages
- Clean, intuitive interface with minimal clutter

## External Dependencies
- **Google Places API** - Business search and details
- **Google Maps URLs** - Review link generation
- **Backend Django API** - Data persistence and campaign management
- **ShadCN UI Components** - Consistent design system
- **Lucide React Icons** - UI iconography

## Testing Approach
- **Test Mode Campaigns** - Safe testing without sending real emails
- **Google Places Sandbox** - Development environment testing
- **Form Validation Testing** - Comprehensive input validation
- **Responsive Design Testing** - Cross-device compatibility

## Performance Considerations
- **Debounced Search** - 500ms delay on autocomplete to reduce API calls
- **Session Token Management** - Optimized Google Places API billing
- **Lazy Loading** - Components load as needed
- **Efficient State Updates** - Minimal re-renders with targeted state changes

## Security & Privacy
- **API Key Protection** - Server-side Google Places API integration
- **Input Validation** - Both client and server-side validation
- **Plan Verification** - Backend enforcement of subscription restrictions
- **Data Sanitization** - Proper handling of user input and business data