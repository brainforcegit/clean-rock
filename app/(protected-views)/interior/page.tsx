"use client";

import { useReducer } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, ArrowRight, Home, Sparkles, Download, Paintbrush, Share2, Copy } from "lucide-react";
import { ImageUploader } from "./components/ImageUploader";
import { StyleGrid } from "./components/StyleGrid";
import { ResultsGallery } from "./components/ResultsGallery";
import { BeforeAfter } from "./components/BeforeAfter";
import { ExportOptions } from "./components/ExportOptions";
import { GenerationProgress } from "./components/GenerationProgress";
import { ProgressBar } from "./components/ProgressBar";
import { MaskingCanvasWithChat } from "./components/MaskingCanvasWithChat";
import { QuickEditModal } from "./components/QuickEditModal";
import { Input } from "@/components/ui/input";
import { useInteriorAI } from "./logic/useInteriorAI";
import { ErrorBoundary } from "./components/ErrorBoundary";

interface AppState {
  currentStep: number;
  showEditModal: boolean;
  editedImage: string | null;
  portalLink: string | null;
}

type AppAction =
  | { type: 'SET_STEP'; payload: number }
  | { type: 'NEXT_STEP' }
  | { type: 'PREV_STEP' }
  | { type: 'SHOW_EDIT_MODAL'; payload: boolean }
  | { type: 'SET_EDITED_IMAGE'; payload: string | null }
  | { type: 'SET_PORTAL_LINK'; payload: string | null };

const initialState: AppState = {
  currentStep: 1,
  showEditModal: false,
  editedImage: null,
  portalLink: null,
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_STEP':
      return { ...state, currentStep: action.payload };
    case 'NEXT_STEP':
      return { ...state, currentStep: Math.min(state.currentStep + 1, 5) };
    case 'PREV_STEP':
      return { ...state, currentStep: Math.max(state.currentStep - 1, 1) };
    case 'SHOW_EDIT_MODAL':
      return { ...state, showEditModal: action.payload };
    case 'SET_EDITED_IMAGE':
      return { ...state, editedImage: action.payload };
    case 'SET_PORTAL_LINK':
      return { ...state, portalLink: action.payload };
    default:
      return state;
  }
}

export default function InteriorAIPage() {
  const {
    uploadedImage,
    selectedStyle,
    generatedImages,
    isGenerating,
    maskDataUrl,
    maskPrompt,
    handleImageUpload,
    handleMaskComplete,
    handleStyleSelect,
    handleGenerate,
    handleExport,
    handleShare,
  } = useInteriorAI();

  const [state, dispatch] = useReducer(appReducer, initialState);
  const { currentStep, showEditModal, editedImage, portalLink } = state;

  // Navigation handlers
  const canProceed = () => {
    switch (currentStep) {
      case 1: return !!uploadedImage;
      case 2: return !!selectedStyle;
      case 3: return generatedImages.length > 0;
      case 4: return generatedImages.length > 0;
      case 5: return !!portalLink;
      default: return true;
    }
  };

  const handleNext = async () => {
    if (currentStep === 2) {
      // Generate after style selection
      await handleGenerate();
    }
    if (currentStep < 5) {
      dispatch({ type: 'NEXT_STEP' });
    }
  };

  const handleEdit = (maskData: string, prompt: string) => {
    handleMaskComplete(maskData, prompt);
    // In production, this would regenerate with mask
    dispatch({ type: 'SET_EDITED_IMAGE', payload: generatedImages[0] }); // Mock for now
    dispatch({ type: 'SHOW_EDIT_MODAL', payload: false });
  };

  const handleCreatePortal = () => {
    const link = handleShare();
    dispatch({ type: 'SET_PORTAL_LINK', payload: link });
  };

  const handleBack = () => {
    if (currentStep > 1) {
      dispatch({ type: 'PREV_STEP' });
    }
  };

  const handleStepClick = (step: number) => {
    dispatch({ type: 'SET_STEP', payload: step });
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gray-50">
      {/* Progress Bar */}
      <ProgressBar currentStep={currentStep} onStepClick={handleStepClick} />

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-lg bg-purple-500 flex items-center justify-center">
              <Home className="h-5 w-5 text-white" />
            </div>
            <h1 className="text-3xl font-bold">Interior AI Designer</h1>
          </div>
          <p className="text-gray-600">Transform any room with AI</p>
        </div>

        {/* Step Content */}
        <div className="min-h-[500px]">
          {currentStep === 1 && (
            <div className="space-y-6">
              <Card className="p-8">
                <h2 className="text-2xl font-semibold mb-4">Step 1: Upload Your Room Photo</h2>
                <p className="text-gray-600 mb-6">Start by uploading a photo of the room you want to transform</p>
                <ImageUploader
                  onImageUpload={handleImageUpload}
                  uploadedImage={uploadedImage}
                />
              </Card>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6">
              <Card className="p-8">
                <h2 className="text-2xl font-semibold mb-4">Step 2: Choose Your Design Style</h2>
                <p className="text-gray-600 mb-6">Select the interior design style that matches your vision</p>
                {uploadedImage && (
                  <div className="mb-6">
                    <img 
                      src={uploadedImage} 
                      alt="Uploaded room"
                      className="w-full max-w-md mx-auto rounded-lg shadow-md"
                    />
                  </div>
                )}
                <StyleGrid
                  selectedStyle={selectedStyle}
                  onStyleSelect={handleStyleSelect}
                />
              </Card>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6">
              <Card className="p-8">
                <h2 className="text-2xl font-semibold mb-4">Step 3: Generating Your Design</h2>
                <GenerationProgress isGenerating={isGenerating} />
                {generatedImages.length > 0 && (
                  <div className="text-center py-8">
                    <p className="text-green-600 mb-4">✓ Design generated successfully!</p>
                  </div>
                )}
              </Card>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-6">
              <Card className="p-8">
                <h2 className="text-2xl font-semibold mb-4">Step 4: Edit & Review</h2>
                <p className="text-gray-600 mb-6">Review your design or make edits</p>
                
                {generatedImages.length > 0 && uploadedImage && (
                  <>
                    <BeforeAfter
                      beforeImage={uploadedImage}
                      afterImage={editedImage || generatedImages[0]}
                    />
                    
                    <div className="flex justify-center gap-4 mt-6">
                      <Button
                        variant="outline"
                        onClick={() => dispatch({ type: 'SHOW_EDIT_MODAL', payload: true })}
                      >
                        <Paintbrush className="h-4 w-4 mr-2" />
                        Edit Specific Areas
                      </Button>
                      <ExportOptions
                        images={[editedImage || generatedImages[0]]}
                        onExport={handleExport}
                        onShare={handleShare}
                      />
                    </div>
                  </>
                )}
              </Card>
            </div>
          )}

          {currentStep === 5 && (
            <div className="space-y-6">
              <Card className="p-8">
                <h2 className="text-2xl font-semibold mb-4">Step 5: Create Client Portal</h2>
                <p className="text-gray-600 mb-6">Share your design for client feedback</p>
                
                <div className="text-center">
                  {!portalLink ? (
                    <>
                      <p className="text-gray-600 mb-6">Ready to share with your client?</p>
                      <Button
                        size="lg"
                        onClick={handleCreatePortal}
                        className="bg-purple-500 hover:bg-purple-600"
                      >
                        <Share2 className="mr-2 h-5 w-5" />
                        Create Client Portal
                      </Button>
                    </>
                  ) : (
                    <>
                      <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6">
                        <p className="text-green-800 font-medium mb-2">✓ Portal created successfully!</p>
                        <p className="text-sm text-green-700 mb-4">Share this link with your client:</p>
                        <div className="flex gap-2 max-w-md mx-auto">
                          <Input
                            value={portalLink}
                            readOnly
                            className="font-mono text-sm"
                            onClick={(e) => e.currentTarget.select()}
                          />
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => navigator.clipboard.writeText(portalLink)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => window.open(portalLink, '_blank')}
                      >
                        View Portal
                      </Button>
                    </>
                  )}
                </div>
              </Card>
            </div>
          )}
        </div>

        {/* Navigation Buttons */}
        <div className="flex justify-between items-center mt-8">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={currentStep === 1}
            className="min-w-[120px]"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>

          <div className="text-sm text-gray-500">
            Step {currentStep} of 5
          </div>

          <Button
            onClick={handleNext}
            disabled={!canProceed() || currentStep === 5}
            className="min-w-[120px] bg-purple-500 hover:bg-purple-600"
          >
            {currentStep === 5 ? (
              <>
                <Download className="mr-2 h-4 w-4" />
                Download
              </>
            ) : (
              <>
                Next
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Edit Modal */}
      <QuickEditModal
        isOpen={showEditModal}
        onClose={() => dispatch({ type: 'SHOW_EDIT_MODAL', payload: false })}
        imageUrl={generatedImages[0] || ''}
        onSubmit={handleEdit}
      />
      </div>
    </ErrorBoundary>
  );
}