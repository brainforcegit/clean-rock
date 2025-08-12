# Citations Feature

## Overview
The Citations feature allows users to create and manage business citations across 350+ directories. It includes a premium onboarding flow with trust signals, interactive elements, comprehensive business management capabilities, and a complete separation between test and regular citations.

## Complete Citations Workflow

### 1. Initial User Experience (No Businesses)

When users first visit `/citations`, they see a premium onboarding experience designed to build trust and convert:

#### Trust & Authority Elements
- **Glowing Trust Badge**: "⭐ Trusted by 14,000+ local businesses"
  - Shimmer animation sweeping across badge every 2 seconds
  - Pulsing green glow effect around edges
  - Spinning star icon with 3-second rotation
  - Gradient text with green-to-emerald colors

#### Split Gradient Headline
```
Rank higher on Google Maps,
[GRADIENT TEXT] secure more paid clients
```

#### Interactive Carousel Showcase
**5 Key Features:**
- **350+ Business Directories** - Submit to top local directories with one click
- **Instant Submission** - Create all citations in under 2 minutes  
- **Real-time Tracking** - Monitor citation status and deployment progress
- **NAP Consistency** - Ensure Name, Address, Phone are uniform everywhere
- **Duplicate Detection** - Automatically identify and fix duplicate listings

#### Call-to-Action
- **Primary**: "Get started" → Creates new business entry
- **Secondary**: "Learn more" → More information
- Opens business creation in new tab to preserve onboarding

### 2. Business Creation Flow

#### A. Test Citation Path (Free/Demo Users)
1. **User clicks "Get started"** → Redirected to new business page
2. **Test Mode Toggle Available** → Only shows when no citations exist
3. **User enables "✨ Test Mode"** → Auto-opens confirmation popup
4. **Pre-filled Test Data**: Bon Bon Hair Salon information automatically populated
5. **Confirmation Dialog Shows**:
   - Business: "Bon Bon Hair Salon"
   - "✨ Test Mode: This will create a citation with FAKE data. No credits will be used."
   - What happens next: Citation creation steps
6. **User clicks "Create Citations"** → Test citation created with:
   - `test_mode: true`
   - `domain_name: "localrank.pages.dev"`
   - Sample business data (Bon Bon Hair Salon details)

#### B. Regular Citation Path (Paid Users)
1. **User clicks "Get started"** → Redirected to new business page
2. **Business Information Required** → User fills out complete business details
3. **User clicks "Create Citations"** → Confirmation popup shows
4. **User confirms** → Regular citations created with:
   - `test_mode: false`
   - Production domains from domain config files
   - User's actual business data

### 3. Citation Management Experience

#### Test Citations Display
- **Header Badge**: "✨ Test Citations" (orange styling)
- **URL Display**: Shows "localrank.pages.dev/bon-bon-hair-salon-nyzmg" 
- **Status**: Always shows "Deployed" with green checkmark
- **Upgrade Banner**: Shows "Upgrade to Create Real Citations" instead of boost banners
- **CTA**: "Upgrade to Pro Plans" → redirects to `/upgrade`

#### Regular Citations Display  
- **Header Badge**: "🚀 Live Citations" (green styling)
- **URL Display**: Shows actual production URLs when deployed
- **Status**: Real status (Waiting, Deployed, Failed)
- **Boost Banners**: Shows citation boost opportunities
- **CTA**: Various boost and enhancement options

### 4. Dashboard Views

#### Main Dashboard (`/citations`)
- **Shows Both**: Test and regular citations with clear visual distinction
- **Test Business Rows**: 
  - Light orange background tint
  - "✨ Test Citations" badge
  - "🗺️ Test citations on localrank.pages.dev - Create real citations to rank on Google"
  - "🚀 Create Real Citations" button
- **Regular Business Rows**: 
  - Normal styling
  - Boost options and status
- **Search & Filter**: Works across both test and regular citations

#### Business Detail Pages (`/citations/business/[id]`)
- **Smart Test Mode Toggle**: Only appears when no citations exist
- **Citations Already Created**: Button disabled, shows "Citations Already Created"
- **Business Info Dropdown**: Collapses after successful citation creation
- **Proper Badge Display**: Shows citation type based on actual citations

## Technical Architecture

### Backend Implementation

#### Database Schema
```python
class Citation(models.Model):
    location = models.ForeignKey(Location)
    domain_name = models.CharField(max_length=255)
    url_path = models.CharField(max_length=1024)
    test_mode = models.BooleanField(default=True)  # Key field for separation
    status = models.CharField(choices=CitationStatusEnum)
    retry_count = models.IntegerField(default=0)
    meta = models.JSONField(default=dict)
```

#### API Endpoints
- `GET /citations/list/` - Returns all citations with `test_mode` field
- `POST /citations/create/` - Creates citation with proper `test_mode` value
- `GET /citations/business/{uuid}/get_citations/` - Filtered by business

#### Citation Creation Logic
```python
# In CitationViewSet.create()
citation = Citation.objects.create(
    location=location,
    domain_name=domain_name,
    url_path=f"/{subpage_path}",
    status=CitationStatusEnum.WAITING.value,
    test_mode=test_mode  # Properly set based on request
)
```

### Frontend Implementation

#### Type Definitions
```typescript
export interface Citation {
  id: string;
  domain_name: string; // For test detection
  url_path: string;
  test_mode: boolean; // Primary field for test/regular separation
  status: "WAITING" | "DEPLOYED" | "FAILED" | string;
  // ... other fields
}
```

#### State Management
```typescript
// Test mode toggle (only when no citations exist)
const [useTestData, setUseTestData] = useState(false);

// Test business data (Bon Bon Hair Salon)
const [testBusinessData, setTestBusinessData] = useState({
  name: "Bon Bon Hair Salon",
  address: "353 Lexington Ave, New York, NY 10016, United States",
  phone_number: "+1 212-286-5300",
  // ... full test data
});
```

#### Smart Conditional Rendering
```typescript
// URL Display Logic
{business?.business_details?.test_mode || useTestData || citation.test_mode ? (
  <a href="https://localrank.pages.dev/bon-bon-hair-salon-nyzmg/">
    localrank.pages.dev/bon-bon-hair-salon-nyzmg
  </a>
) : (
  // Regular citation URL logic
)}

// Banner Display Logic
{business?.business_details?.test_mode || useTestData ? (
  <UpgradeBanner /> // Custom upgrade CTA
) : (
  <BoostBanner />   // Regular boost options
)}
```

## Key Features

### Test vs Regular Citation Separation

#### Complete Workflow Isolation
- **Different Creation Flows**: Test mode has automatic popup, regular requires full info
- **Different Data Sources**: Test uses hardcoded Bon Bon Hair Salon, regular uses user input
- **Different Backend Processing**: Test mode uses `localrank.pages.dev`, regular uses production domains
- **Different UI Display**: Distinct badges, URLs, statuses, and CTA options

#### Visual Distinction
- **Color Coding**: Orange for test (⚠️ warning), green for regular (✅ live)
- **Clear Badges**: "✨ Test Citations" vs "🚀 Live Citations"
- **Contextual CTAs**: "Upgrade to Pro Plans" vs "Boost Citations"
- **Status Handling**: Test always shows "Deployed", regular shows real status

#### Smart Detection
- **Multiple Checks**: Uses `test_mode` field, `domain_name`, and business flags
- **Fallback Logic**: Citation-level detection when business-level flags missing
- **Consistent Behavior**: Same logic across dashboard and detail pages

### Business Information Management
- **Enhanced Form**: Complete business details with validation
- **Auto-collapse**: Business info dropdown hides after citation creation
- **Progress Tracking**: Clear indicators for completion status
- **Test Mode Override**: Skip validation when in test mode

### Citation Operations
- **Status Tracking**: Real-time updates for deployment progress
- **Export Functionality**: Download citation data as CSV
- **Search & Filter**: Find citations across all businesses
- **Bulk Operations**: Manage multiple citations efficiently

## Subscription Integration

### Plan-Based Access
- **FREE**: Test citations only, upgrade prompts
- **PRO**: Production citations for 1 business
- **UNLIMITED**: Production citations, unlimited businesses
- **ENTERPRISE**: Full access with high daily limits

### Limit Enforcement
```python
def check_can_create_citation(self, business: Business, test_mode: bool):
    if limits["test_mode_only"] and not test_mode:
        return False, "Upgrade required for production citations"
    
    if test_mode:
        return True, ""  # Test mode always allowed
        
    # Check business and daily limits for production
```

## File Structure
```
citations/
├── README.md                    # This comprehensive documentation
├── page.tsx                     # Main dashboard with test/regular separation
├── business/
│   └── [id]/
│       └── page.tsx            # Business detail page with smart toggles
├── business/components/
│   └── BonusCitations.tsx      # Boost components (hidden for test)
└── types.ts                    # TypeScript interfaces with test_mode
```

## Development Guidelines

### When Adding New Features
1. **Always Consider Test Mode**: Every new feature should handle test vs regular citations
2. **Use test_mode Field**: Primary source of truth for citation type
3. **Fallback Detection**: Include domain-name checks for backward compatibility
4. **Visual Consistency**: Orange for test, green for regular, clear CTAs

### Testing Checklist
- [ ] Test citations show upgrade CTAs, not boost banners
- [ ] Regular citations show boost options appropriately
- [ ] Dashboard correctly filters and displays both types
- [ ] Test mode toggle only appears when no citations exist
- [ ] URLs display correctly for both test and regular citations
- [ ] Status badges reflect proper states for each type

### Backend Requirements
- [ ] Citation creation sets `test_mode` field correctly
- [ ] API serializers include `test_mode` in responses
- [ ] Subscription limits enforce test-only for free users
- [ ] Domain configuration separates test vs production domains

## Recent Updates (Latest Implementation)

### ✅ Complete Test vs Regular Citation Separation
- **Backend Fixes**: Added `test_mode` to CitationSerializer and creation logic
- **Frontend Logic**: Smart detection using multiple citation flags
- **Visual Distinction**: Clear badges, colors, and CTAs for each type
- **Workflow Isolation**: Completely separate user flows for test vs regular
- **Dashboard Integration**: Unified view with clear type indicators

### ✅ Enhanced Test Citation Experience  
- **Auto-popup**: Test mode toggle automatically opens confirmation
- **Pre-filled Data**: Bon Bon Hair Salon information from provided URL
- **Upgrade CTAs**: Professional upgrade banners replace boost offers
- **URL Display**: Shows correct test citation URL format
- **Status Handling**: Test citations always show as "Deployed"

### ✅ Business Management Improvements
- **Smart Toggles**: Test mode only available when appropriate
- **Auto-collapse**: Business info dropdown behavior improved
- **Button States**: Clear messaging for already-created citations
- **Progress Indicators**: Better user feedback throughout process

## Usage Notes
- **Test Mode Purpose**: Allows users to experience the citation flow without using credits
- **Upgrade Path**: Clear conversion funnel from test to paid plans
- **Data Consistency**: Test citations use consistent, realistic business data
- **Performance**: Efficient filtering and rendering for large citation lists
- **Accessibility**: Proper ARIA labels and keyboard navigation support