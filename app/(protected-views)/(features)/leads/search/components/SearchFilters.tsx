import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  MapPin,
  Building,
  Phone,
  Mail,
  Loader2,
  Check,
  ChevronsUpDown,
  X,
  Globe
} from 'lucide-react';
import type { Country } from '@/lib/api/generated';

interface SearchFiltersProps {
  location: string;
  setLocation: (location: string) => void;
  country: string;
  setCountry: (country: string) => void;
  clearCountryManually: () => void;
  industries: string[];
  setIndustries: (industries: string[]) => void;
  phoneRequired: boolean;
  setPhoneRequired: (required: boolean) => void;
  emailRequired: boolean;
  setEmailRequired: (required: boolean) => void;
  quantity: number;
  setQuantity: (quantity: number) => void;
  testMode: boolean;
  setTestMode: (testMode: boolean) => void;
  countryWideSearch: boolean;
  setCountryWideSearch: (enabled: boolean) => void;
  availableIndustries: string[];
  availableCountries: Country[];
  loadingFilters: boolean;
  loadingCountries: boolean;
  estimatedCredits: number;
  isCreatingSearch: boolean;
  hasInsufficientCredits: boolean;
  searchError: string | null;
  onCreateSearch: () => void;
  contactInfoExpanded: boolean;
  setContactInfoExpanded: (expanded: boolean) => void;
}

export const SearchFilters: React.FC<SearchFiltersProps> = ({
  location,
  setLocation,
  country,
  setCountry,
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
  availableIndustries,
  availableCountries,
  loadingFilters,
  loadingCountries,
  estimatedCredits,
  isCreatingSearch,
  hasInsufficientCredits,
  searchError,
  onCreateSearch,
  contactInfoExpanded,
  setContactInfoExpanded,
}) => {
  const [industryPopoverOpen, setIndustryPopoverOpen] = React.useState(false);
  const [countryPopoverOpen, setCountryPopoverOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [countrySearchTerm, setCountrySearchTerm] = React.useState('');

  // Function to format industry names for display (remove underscores, capitalize)
  const formatIndustryName = (industry: string) => {
    return industry
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (l: string) => l.toUpperCase());
  };

  // Filter industries based on search term
  const filteredIndustries = availableIndustries.filter(industry =>
    formatIndustryName(industry).toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  // No need for custom filtering - Command component handles it internally
  
  // Get selected country object
  const selectedCountry = availableCountries.find(c => c.code === country);

  const addIndustry = (industry: string) => {
    if (industries.includes(industry)) {
      setIndustries(industries.filter(i => i !== industry));
    } else {
      setIndustries([...industries, industry]);
    }
    // Don't close the popover to allow multiple selections
  };

  const removeIndustry = (industryToRemove: string) => {
    setIndustries(industries.filter(industry => industry !== industryToRemove));
  };

  // Function to select all visible/filtered industries
  const selectAllVisible = () => {
    const newIndustries = [...industries];
    filteredIndustries.forEach(industry => {
      if (!newIndustries.includes(industry)) {
        newIndustries.push(industry);
      }
    });
    setIndustries(newIndustries);
  };

  return (
    <Card className="bg-gray-50/70 lg:sticky lg:top-4 overflow-hidden shadow-md">
      <CardContent className="p-3 sm:p-4 space-y-4 sm:space-y-5">
        {/* Location Section */}
        <div className="space-y-3">
          <Label className="font-medium text-sm text-gray-800 flex items-center">
            <MapPin className="h-4 w-4 text-blue-500 mr-2" />
            Location
          </Label>
          
          <Input
            type="text"
            placeholder={countryWideSearch ? "Location not needed for country-wide search" : "Enter a city or state"}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            disabled={isCreatingSearch || countryWideSearch}
            className={`w-full border-blue-200 hover:border-blue-300 focus:ring-blue-500 focus:border-blue-500 focus-visible:ring-blue-500 ${countryWideSearch ? 'bg-gray-100 text-gray-500' : ''}`}
          />
          
          {/* Selected Location Badge */}
          {location.trim() && (
            <div className="flex flex-wrap gap-2 justify-start">
              <Badge className="bg-blue-50 text-blue-700 hover:bg-blue-100 py-1.5 pl-3 pr-2 border border-blue-200 font-medium break-words text-xs sm:text-sm">
                <MapPin className="h-3 w-3 mr-1" />
                {selectedCountry && `${selectedCountry.name}, `}
                {location.charAt(0).toUpperCase() + location.slice(1)}
              </Badge>
            </div>
          )}
          
          <p className="text-xs text-gray-500">
            {countryWideSearch ? "Country-wide search enabled - location input disabled" : "Enter a city or state to search for businesses"}
          </p>
        </div>

        {/* Country-wide Search Toggle */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-medium flex items-center">
                <Globe className="h-4 w-4 text-gray-500 mr-2" />
                Country-wide Search
              </h4>
              <p className="text-xs text-gray-400 mt-0.5">Search entire country instead of specific location</p>
            </div>
            <Switch
              checked={countryWideSearch}
              onCheckedChange={setCountryWideSearch}
              disabled={isCreatingSearch}
              className="data-[state=checked]:bg-blue-600"
            />
          </div>
        </div>

        {/* Country Section - Always visible to prevent layout shifts */}
        <div className={`space-y-3 transition-opacity duration-200 ${!countryWideSearch ? 'opacity-50' : 'opacity-100'}`}>
          <Label className={`font-medium text-sm flex items-center ${countryWideSearch ? 'text-gray-800' : 'text-gray-400'}`}>
            <Globe className={`h-4 w-4 mr-2 ${countryWideSearch ? 'text-blue-500' : 'text-gray-400'}`} />
            Country {countryWideSearch ? "(Required)" : "(Optional)"}
          </Label>
          
          {/* Selected Country Badge */}
          {selectedCountry && (
            <div className="flex flex-wrap gap-2 justify-start">
              <Badge className={`py-1.5 pl-3 pr-2 border font-medium break-words text-xs sm:text-sm ${
                countryWideSearch 
                  ? 'bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200' 
                  : 'bg-gray-50 text-gray-500 border-gray-200'
              }`}>
                <Globe className="h-3 w-3 mr-1" />
                {selectedCountry.name} ({selectedCountry.code})
                <button
                  onClick={clearCountryManually}
                  className={`ml-2 rounded-full p-0.5 transition-colors ${
                    countryWideSearch 
                      ? 'hover:bg-blue-200' 
                      : 'hover:bg-gray-200'
                  }`}
                  disabled={isCreatingSearch || !countryWideSearch}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            </div>
          )}
          
          {/* Country Selector */}
          <Popover open={countryWideSearch && countryPopoverOpen} onOpenChange={countryWideSearch ? setCountryPopoverOpen : undefined}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={countryWideSearch && countryPopoverOpen}
                className={`w-full justify-between transition-colors ${
                  countryWideSearch 
                    ? 'border-blue-200 hover:border-blue-300 hover:bg-blue-50 focus:ring-blue-500 focus:border-blue-500' 
                    : 'border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed'
                }`}
                disabled={isCreatingSearch || loadingCountries || !countryWideSearch}
              >
                {!countryWideSearch ? "Enable country-wide search to select country" :
                 loadingCountries ? "Loading countries..." : 
                 selectedCountry ? `${selectedCountry.name} (${selectedCountry.code})` :
                 "Select country..."}
                <ChevronsUpDown className={`ml-2 h-4 w-4 shrink-0 opacity-50 ${
                  countryWideSearch ? 'text-blue-400' : 'text-gray-300'
                }`} />
              </Button>
            </PopoverTrigger>
            {countryWideSearch && (
              <PopoverContent className="w-[var(--radix-popover-trigger-width)] max-w-sm p-0 border-blue-200" align="start" side="bottom">
                <Command>
                  <CommandInput 
                    placeholder="Search countries..." 
                    className="border-none focus:ring-0" 
                    value={countrySearchTerm}
                    onValueChange={setCountrySearchTerm}
                  />
                  <CommandEmpty>No country found.</CommandEmpty>
                  <CommandGroup className="max-h-64 overflow-auto">
                    {availableCountries.map((countryItem) => (
                      <CommandItem
                        key={countryItem.code}
                        value={`${countryItem.name} ${countryItem.code}`}
                        onSelect={() => {
                          setCountry(countryItem.code);
                          setCountryPopoverOpen(false);
                        }}
                        className="hover:bg-blue-50 cursor-pointer justify-start"
                      >
                        <Check
                          className={`mr-2 h-4 w-4 text-blue-600 ${
                            country === countryItem.code ? "opacity-100" : "opacity-0"
                          }`}
                        />
                        <div className="flex flex-col items-start">
                          <span className="text-left">{countryItem.name} ({countryItem.code})</span>
                          <span className="text-xs text-gray-500">{countryItem.business_count.toLocaleString()} businesses</span>
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </Command>
                {/* Clear selection button */}
                {country && (
                  <div className="p-2 border-t border-gray-100 bg-gray-50/50">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        clearCountryManually();
                        setCountryPopoverOpen(false);
                      }}
                      className="w-full text-xs hover:bg-red-50 hover:text-red-700 hover:border-red-300"
                    >
                      Clear Selection
                    </Button>
                  </div>
                )}
              </PopoverContent>
            )}
          </Popover>
          
          <p className={`text-xs transition-colors ${
            countryWideSearch ? 'text-gray-500' : 'text-gray-400'
          }`}>
            {countryWideSearch ? "Required: Select a country for country-wide search" : "Enable country-wide search to select a specific country"}
          </p>
        </div>

        {/* Industries Section */}
        <div className="space-y-3">
          <Label className="font-medium text-sm text-gray-800 flex items-center">
            <Building className="h-4 w-4 text-blue-500 mr-2" />
            Industries {industries.length > 0 && `(${industries.length})`}
          </Label>
          
          {/* Selected Industries - Always show consistently */}
          {industries.length > 0 && (
            <div className="flex flex-wrap gap-2 justify-start">
              {industries.map((industry, index) => (
                <Badge 
                  key={index} 
                  className="bg-blue-50 text-blue-700 hover:bg-blue-100 py-1.5 pl-3 pr-2 whitespace-nowrap border border-blue-200 font-medium"
                >
                  {formatIndustryName(industry)}
                  <button
                    onClick={() => removeIndustry(industry)}
                    className="ml-2 hover:bg-blue-200 rounded-full p-0.5 transition-colors"
                    disabled={isCreatingSearch}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
          
          {/* Industry Selector */}
          <Popover open={industryPopoverOpen} onOpenChange={setIndustryPopoverOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={industryPopoverOpen}
                className="w-full justify-between border-blue-200 hover:border-blue-300 hover:bg-blue-50 focus:ring-blue-500 focus:border-blue-500"
                disabled={isCreatingSearch || loadingFilters}
              >
                {loadingFilters ? "Loading industries..." : 
                 industries.length > 0 ? `${industries.length} ${industries.length === 1 ? 'industry' : 'industries'} selected` :
                 "Select industries..."}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50 text-blue-400" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[var(--radix-popover-trigger-width)] max-w-sm p-0 border-blue-200" align="start" side="bottom">
              <Command>
                <CommandInput 
                  placeholder="Search industries..." 
                  className="border-none focus:ring-0" 
                  value={searchTerm}
                  onValueChange={setSearchTerm}
                />
                <CommandEmpty>No industry found.</CommandEmpty>
                <CommandGroup className="max-h-64 overflow-auto">
                  {filteredIndustries.map((industry) => (
                    <CommandItem
                      key={industry}
                      value={industry}
                      onSelect={() => addIndustry(industry)}
                      className="hover:bg-blue-50 cursor-pointer justify-start"
                    >
                      <Check
                        className={`mr-2 h-4 w-4 text-blue-600 ${
                          industries.includes(industry) ? "opacity-100" : "opacity-0"
                        }`}
                      />
                      <span className="text-left">{formatIndustryName(industry)}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </Command>
              {/* Select All and Close buttons */}
              <div className="p-2 border-t border-gray-100 bg-gray-50/50 space-y-2">
                {filteredIndustries.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={selectAllVisible}
                    className="w-full text-xs hover:bg-green-50 hover:text-green-700 hover:border-green-300"
                    disabled={filteredIndustries.every(industry => industries.includes(industry))}
                  >
                    Select All {searchTerm ? `for "${searchTerm}"` : `(${filteredIndustries.length})`}
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIndustryPopoverOpen(false)}
                  className="w-full text-xs hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300"
                >
                  Done Selecting
                </Button>
              </div>
            </PopoverContent>
          </Popover>


          
          <p className="text-xs text-gray-500">
            Optional: Select specific industries to filter results
          </p>
        </div>

        {/* Contact Information Filters - Accordion */}
        <Accordion type="single" collapsible value={contactInfoExpanded ? "contact-info" : ""} onValueChange={(value) => setContactInfoExpanded(value === "contact-info")}>
          <AccordionItem value="contact-info" className="border-t border-gray-200">
            <AccordionTrigger className="py-3 hover:no-underline">
              <Label className="font-medium text-sm text-gray-800">Contact Information</Label>
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              <div className="space-y-4">
                {/* Phone Availability */}
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-medium flex items-center">
                      <Phone className="h-4 w-4 text-gray-500 mr-2" />
                      Phone Required
                    </h4>
                    <p className="text-xs text-gray-400 mt-0.5">Only show leads with phone numbers</p>
                  </div>
                  <Switch
                    checked={phoneRequired}
                    onCheckedChange={setPhoneRequired}
                    disabled={isCreatingSearch}
                    className="data-[state=checked]:bg-blue-600"
                  />
                </div>

                {/* Email Availability */}
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-medium flex items-center">
                      <Mail className="h-4 w-4 text-gray-500 mr-2" />
                      Email Required
                    </h4>
                    <p className="text-xs text-gray-400 mt-0.5">Only show leads with email addresses</p>
                  </div>
                  <Switch
                    checked={emailRequired}
                    onCheckedChange={setEmailRequired}
                    disabled={isCreatingSearch}
                    className="data-[state=checked]:bg-blue-600"
                  />
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        {/* Quantity Section */}
        <div className="space-y-3 pt-2 border-t border-gray-200">
          <Label className="font-medium text-sm text-gray-800">Lead Quantity</Label>
          <Input
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 100)}
            min={1}
            max={10000}
            step={100}
            disabled={isCreatingSearch}
            className="w-full text-center h-10 bg-white border border-gray-300 focus-visible:ring-blue-500 text-gray-900 font-medium"
            placeholder="Enter quantity"
          />
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => setQuantity(1000)}
              disabled={isCreatingSearch}
              className="px-2 py-1 text-xs font-normal bg-gray-50 border border-gray-200 text-gray-600 rounded hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 transition-colors"
            >
              1,000
            </button>
            <button
              type="button"
              onClick={() => setQuantity(5000)}
              disabled={isCreatingSearch}
              className="px-2 py-1 text-xs font-normal bg-gray-50 border border-gray-200 text-gray-600 rounded hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 transition-colors"
            >
              5,000
            </button>
            <button
              type="button"
              onClick={() => setQuantity(10000)}
              disabled={isCreatingSearch}
              className="px-2 py-1 text-xs font-normal bg-gray-50 border border-gray-200 text-gray-600 rounded hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 transition-colors"
            >
              10,000
            </button>
          </div>
          <p className="text-xs text-gray-500 text-center">
            Cost: {estimatedCredits.toLocaleString()} credits • 5 credits = 1 client
          </p>
        </div>

        {/* Test Mode Toggle */}
        <div className="space-y-3 pt-2 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Switch
                id="testModeToggle"
                checked={testMode}
                onCheckedChange={setTestMode}
                disabled={isCreatingSearch}
                className={testMode ? "data-[state=checked]:bg-orange-400" : ""}
              />
              <Label 
                htmlFor="testModeToggle" 
                className={`text-sm font-medium ${testMode ? "text-orange-500" : ""}`}
              >
                ✨ Test Mode
              </Label>
            </div>
            {testMode && (
              <Badge variant="outline" className="bg-orange-50 text-orange-600 border-orange-200 text-xs">
                Active
              </Badge>
            )}
          </div>
          {testMode && (
            <div className="text-xs text-orange-600 bg-orange-50 rounded px-2 py-1">
              Test mode enabled - Sample data shown, no credits will be used
            </div>
          )}
        </div>

        {/* Create Search Button */}
        <div className="pt-4 flex flex-col items-center">
          <Button
            className={`w-full flex flex-col items-center justify-center px-4 sm:px-6 py-3 rounded-full shadow-md font-semibold text-sm sm:text-md focus:outline-none transition-all duration-150 ${
              testMode 
                ? 'bg-gradient-to-b from-orange-400 to-orange-500 text-white' 
                : 'bg-gradient-to-b from-blue-500 to-blue-600 text-white'
            } ${hasInsufficientCredits && !testMode ? 'opacity-50 cursor-not-allowed' : ''}`}
            disabled={isCreatingSearch || (hasInsufficientCredits && !testMode) || (!countryWideSearch && !location.trim()) || (countryWideSearch && !country)}
            onClick={onCreateSearch}
          >
            <div className="flex items-center gap-2">
              {isCreatingSearch && <Loader2 className="h-4 w-4 animate-spin" />}
              <span className="text-center">
                {isCreatingSearch ? 'Creating Search...' : (testMode ? 'Create Test Search' : 'Unlock Leads')}
              </span>
            </div>
            {estimatedCredits !== null && (
              <div className={`mt-1 px-2 py-0.5 rounded-full font-bold text-xs shadow-inner ${
                testMode 
                  ? 'bg-orange-100 text-orange-800' 
                  : 'bg-yellow-300 text-yellow-900'
              }`}>
                {testMode ? 'Free' : `${estimatedCredits} Credits`}
              </div>
            )}
          </Button>
          
          <p className="text-xs text-gray-400 mt-2 text-center break-words px-2">
            {hasInsufficientCredits && !testMode 
              ? 'Insufficient credits - Enable test mode or upgrade to proceed'
              : testMode 
                ? 'Test mode - No credits used, sample data provided'
                : (!countryWideSearch && !location.trim())
                  ? 'Enter a location to create search'
                  : (countryWideSearch && !country)
                    ? 'Select a country for country-wide search'
                  : 'Credits are only deducted if we find contact info.'
            }
          </p>
          
          {searchError && (
            <p className="text-xs text-red-500 mt-2 text-center break-words px-2">
              {searchError}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
