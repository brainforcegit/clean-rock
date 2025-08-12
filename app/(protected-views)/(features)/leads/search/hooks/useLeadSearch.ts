import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { LeadsService } from '@/lib/api/generated';
import type {
  LeadSearchCreateRequest,
  LeadSearchCreate,
  DemoLeadsResponse,
  DemoLead,
  LeadCredit,
  AvailableFiltersResponse,
  CountriesResponse,
  Country
} from '@/lib/api/generated';

// Type that the table expects
interface Lead {
  name: string;
  company: string;
  title: string;
  location: string;
  phone: string;
  url: string;
  email: string;
  desc: string;
}

// Function to escape regex special characters for safe use in RegExp
const escapeRegExp = (str: string) => {
  // Escape characters with special meaning in regular expressions.
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // $& inserts the matched substring.
};

export const useLeadSearch = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Form state
  const [location, setLocation] = useState('');
  const [country, setCountry] = useState('');
  const [industries, setIndustries] = useState<string[]>([]);
  const [phoneRequired, setPhoneRequired] = useState(true);
  const [emailRequired, setEmailRequired] = useState(true);
  const [quantity, setQuantity] = useState(100);
  const [testMode, setTestMode] = useState(false);
  
  const [countryWideSearch, setCountryWideSearch] = useState(false);

  // Track if country was manually cleared to prevent auto-detection
  const [countryManuallyClearedRef, setCountryManuallyClearedRef] = useState(false);

  // Search execution state
  const [isCreatingSearch, setIsCreatingSearch] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Demo leads state - static after initial load
  const [demoLeads, setDemoLeads] = useState<Lead[]>([]);
  const [isLoadingLeads, setIsLoadingLeads] = useState(false);
  const [totalDemoResults, setTotalDemoResults] = useState(0);
  const [demoLeadsLoaded, setDemoLeadsLoaded] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const totalPages = Math.ceil(demoLeads.length / itemsPerPage);

  // Credit state
  const [creditBalance, setCreditBalance] = useState<LeadCredit | null>(null);
  const [loadingCredits, setLoadingCredits] = useState(true);
  const [showCreditAlert, setShowCreditAlert] = useState(false);

  // Available filters state
  const [availableIndustries, setAvailableIndustries] = useState<string[]>([]);
  const [availableCountries, setAvailableCountries] = useState<Country[]>([]);
  const [loadingFilters, setLoadingFilters] = useState(true);
  const [loadingCountries, setLoadingCountries] = useState(true);

  // UI state
  const [showFilters, setShowFilters] = useState(true);
  const [contactInfoExpanded, setContactInfoExpanded] = useState(false);

  // Calculated values
  const estimatedCredits = testMode ? 0 : (quantity * 5);

  // Load credit balance
  useEffect(() => {
    const loadCreditBalance = async () => {
      setLoadingCredits(true);
      try {
        const balance = await LeadsService.getUserLeadCreditBalance();
        setCreditBalance(balance);
      } catch (error: any) {
        console.error('Error loading credit balance:', error);
      } finally {
        setLoadingCredits(false);
      }
    };
    loadCreditBalance();
  }, []);

  // Load available filters
  useEffect(() => {
    const loadAvailableFilters = async () => {
      setLoadingFilters(true);
      try {
        const filters: AvailableFiltersResponse = await LeadsService.getAvailableFilters();
        console.log('Available filters:', filters);
        setAvailableIndustries(filters.categories || []);
      } catch (error: any) {
        console.error('Error loading available filters:', error);
        // Set some default industries as fallback
        setAvailableIndustries([
          'Restaurants',
          'Real Estate',
          'Healthcare',
          'Retail',
          'Professional Services',
          'Construction',
          'Technology',
          'Education',
          'Finance',
          'Entertainment'
        ]);
      } finally {
        setLoadingFilters(false);
      }
    };
    loadAvailableFilters();
  }, []);

  // Load available countries
  useEffect(() => {
    const loadAvailableCountries = async () => {
      setLoadingCountries(true);
      try {
        const response: CountriesResponse = await LeadsService.listAvailableCountries();
        console.log('Available countries:', response);
        setAvailableCountries(response.countries || []);
      } catch (error: any) {
        console.error('Error loading available countries:', error);
        // Set some default countries as fallback
        setAvailableCountries([]);
      } finally {
        setLoadingCountries(false);
      }
    };
    loadAvailableCountries();
  }, []);

  // Check if user has enough credits
  useEffect(() => {
    const availableCredits = creditBalance?.balance || 0;
    if (!loadingCredits && estimatedCredits > availableCredits && !testMode) {
      setShowCreditAlert(true);
    } else {
      setShowCreditAlert(false);
    }
  }, [creditBalance, loadingCredits, estimatedCredits, testMode]);

  // Function to map API response to table format
  const mapDemoLeadToTableLead = (apiLead: DemoLead): Lead => ({
    name: apiLead.full_name || 'Unknown',
    company: apiLead.company || apiLead.business_name || 'Unknown Company',
    title: apiLead.job_title || 'Unknown Title',
    location: apiLead.location || apiLead.address || 'Unknown Location',
    phone: apiLead.phone || 'XXX-XXX-XXXX',
    url: apiLead.url || apiLead.website || 'https://example.com',
    email: apiLead.email || 'example@company.com',
    desc: apiLead.description || 'No description available.'
  });

  // Fetch demo leads only once on component mount
  const fetchInitialDemoLeads = async () => {
    if (demoLeadsLoaded) return;

    setIsLoadingLeads(true);
    setDemoLeadsLoaded(true);

    try {
      // Use a default location for demo leads
      const defaultLocation = 'New York, NY';
      const demoCount = 50;
      const response: DemoLeadsResponse = await LeadsService.getDemoLeads(defaultLocation, demoCount);

      if (response.leads) {
        const mappedLeads = response.leads.map(mapDemoLeadToTableLead);
        setDemoLeads(mappedLeads);
        setTotalDemoResults(response.total_count || mappedLeads.length);
        console.log('Loaded static demo leads from:', defaultLocation);
      } else {
        setDemoLeads([]);
        setTotalDemoResults(0);
      }
    } catch (error) {
      console.error('Error fetching initial demo leads:', error);
      setDemoLeads([]);
      setTotalDemoResults(0);
      // Don't show error toast for demo leads failure
    } finally {
      setIsLoadingLeads(false);
    }
  };

  // Load demo leads only once when component mounts
  useEffect(() => {
    fetchInitialDemoLeads();
  }, []); // Empty dependency array ensures this runs only once

  // Reset page when demo leads change
  useEffect(() => {
    setCurrentPage(1);
  }, [demoLeads.length]);

  // Handle URL parameters for cloned searches
  useEffect(() => {
    // Reset manual clearing flag when new search params come in
    setCountryManuallyClearedRef(false);

    if (searchParams) {
      const locationParam = searchParams.get('location');
      const countryParam = searchParams.get('country');
      const quantityParam = searchParams.get('quantity');
      const testModeParam = searchParams.get('testMode');
      const phoneRequiredParam = searchParams.get('phoneRequired');
      const emailRequiredParam = searchParams.get('emailRequired');
      const industriesParam = searchParams.get('industries');

      if (locationParam) {
        setLocation(locationParam);
      }
      if (countryParam) {
        setCountry(countryParam);
      }
      if (quantityParam) {
        const parsedQuantity = parseInt(quantityParam, 10);
        if (!isNaN(parsedQuantity)) {
          setQuantity(parsedQuantity);
        }
      }
      if (testModeParam === 'true') {
        setTestMode(true);
      }
      if (phoneRequiredParam) {
        setPhoneRequired(phoneRequiredParam === 'true');
      }
      if (emailRequiredParam) {
        setEmailRequired(emailRequiredParam === 'true');
      }
      if (industriesParam) {
        const industriesArray = industriesParam.split(',').filter(Boolean);
        setIndustries(industriesArray);
      }

      // Show success message if parameters were loaded
      if (locationParam || quantityParam || industriesParam) {
        toast.success('Search parameters loaded from cloned search!');
      }
    }
  }, [searchParams]);

  // Auto-detect country from location text for cloned searches
  useEffect(() => {
    if (searchParams && availableCountries.length > 0 && location && !country && !countryManuallyClearedRef) {
      const locationParam = searchParams.get('location');
      const countryParam = searchParams.get('country');

      // Only auto-detect if we have a location from URL params but no country, and user hasn't manually cleared
      if (locationParam && !countryParam) {
        const detectedCountry = availableCountries.find(c =>
          location.toLowerCase().includes(c.name.toLowerCase()) ||
          location.toLowerCase().includes(c.code.toLowerCase())
        );
        if (detectedCountry) {
          setCountry(detectedCountry.code);

          // Clean up location by removing the detected country part
          let cleanedLocation = location;

          // Remove country name (case insensitive)
          const countryNameRegex = new RegExp(`[,\\s]*${escapeRegExp(detectedCountry.name)}[,\\s]*`, 'gi');
          cleanedLocation = cleanedLocation.replace(countryNameRegex, '');

          // Remove country code (case insensitive)
          const countryCodeRegex = new RegExp(`[,\\s]*${escapeRegExp(detectedCountry.code)}[,\\s]*`, 'gi');
          cleanedLocation = cleanedLocation.replace(countryCodeRegex, '');

          // Clean up any trailing/leading commas or spaces
          cleanedLocation = cleanedLocation.replace(/^[,\s]+|[,\s]+$/g, '').trim();

          if (cleanedLocation !== location) {
            setLocation(cleanedLocation);
          }
        }
      }
    }
  }, [searchParams, availableCountries, location, country, countryManuallyClearedRef]);

  // Function to manually clear country and prevent auto-detection
  const clearCountryManually = () => {
    setCountry('');
    setCountryManuallyClearedRef(true);
  };

  // Function to set country and reset manual clearing flag
  const setCountryAndResetFlag = (countryCode: string) => {
    setCountry(countryCode);
    setCountryManuallyClearedRef(false);
  };

  // Create the actual lead search
  const handleCreateSearch = async () => {
    // Validate required fields
    if (!countryWideSearch && !location.trim()) {
      toast.error('Location is required. Please enter a city, state, or region to search for leads.');
      return;
    }
    
    if (countryWideSearch && !country) {
      toast.error('Country is required for country-wide search. Please select a country.');
      return;
    }

    if (industries.length === 0) {
      toast.error('At least one industry must be selected. Please choose the type of businesses you want to find.');
      return;
    }

    if (!quantity || quantity <= 0) {
      toast.error('Lead quantity must be greater than 0');
      return;
    }

    setIsCreatingSearch(true);
    setSearchError(null);

    try {
      // Convert industries to human-friendly format for the human query
      const humanFriendlyIndustries = industries.map(industry =>
        industry.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())
      );

      // Get selected country name for human query
      const selectedCountryObj = availableCountries.find(c => c.code === country);
      
      // For country-wide search, ensure we have a valid country
      if (countryWideSearch && !selectedCountryObj?.name) {
        toast.error('Invalid country selection. Please select a valid country for country-wide search.');
        return;
      }
      
      const locationWithCountry = selectedCountryObj ? `${location}, ${selectedCountryObj.name}` : location;

      const leadSearchRequest: LeadSearchCreateRequest = {
        human_query: countryWideSearch 
          ? `${humanFriendlyIndustries.join(', ')} in ${selectedCountryObj!.name}`
          : `${humanFriendlyIndustries.join(', ')} in ${locationWithCountry}`,
        location: countryWideSearch ? selectedCountryObj!.name : location.trim(),
        country: country || undefined,
        requested_count: quantity,
        industries_filter: industries,
        require_phone: phoneRequired,
        require_email: emailRequired,
        is_test_mode: testMode,
        country_wide_search: countryWideSearch,
      };

      console.log('Lead Search Request:', leadSearchRequest);

      const searchResponse: LeadSearchCreate = await LeadsService.createLeadSearch(leadSearchRequest);
      console.log('Lead search response:', searchResponse);

      toast.success('Lead search created successfully! Redirecting to history...');

      setTimeout(() => {
        router.push('/leads/history');
      }, 1000);

    } catch (error: any) {
      console.error('Error creating lead search:', error);

      let errorMessage = 'Failed to create lead search';

      if (error?.message) {
        errorMessage = error.message;
      } else if (error?.body?.detail) {
        errorMessage = error.body.detail;
      } else if (error?.body?.message) {
        errorMessage = error.body.message;
      }

      setSearchError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsCreatingSearch(false);
    }
  };

  // Pagination functions
  const setPage = (pageNumber: number) => {
    if (!isLoadingLeads && pageNumber >= 1 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };

  const goToPreviousPage = () => {
    if (!isLoadingLeads && currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const goToNextPage = () => {
    if (!isLoadingLeads && currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  // Get paginated demo data
  const getPaginatedLeads = (page: number): Lead[] => {
    const start = (page - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return demoLeads.slice(start, end);
  };

  return {
    // Form state
    location,
    setLocation,
    country,
    setCountry: setCountryAndResetFlag,
    clearCountryManually,
    industries,
    setIndustries,
    phoneRequired,
    setPhoneRequired,
    emailRequired,
    setEmailRequired,
    quantity,
    setQuantity,
    testMode,
    setTestMode,
    countryWideSearch,
    setCountryWideSearch,

    // Search execution
    handleCreateSearch,
    isCreatingSearch,
    searchError,

    // Demo leads
    demoLeads: getPaginatedLeads(currentPage),
    isLoadingLeads,
    totalDemoResults,

    // Pagination
    currentPage,
    totalPages,
    itemsPerPage,
    goToNextPage,
    goToPreviousPage,
    setPage,

    // Credit info
    creditBalance,
    loadingCredits,
    showCreditAlert,
    estimatedCredits,

    // Available filters
    availableIndustries,
    availableCountries,
    loadingFilters,
    loadingCountries,

    // UI state
    showFilters,
    setShowFilters,
    contactInfoExpanded,
    setContactInfoExpanded
  };
};
