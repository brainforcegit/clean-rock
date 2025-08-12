import React, { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useReviewStore } from "../store/reviewStore";


const PaginationRow = () => {
  
  const {totalPages,currentPage,setCurrentPage}=useReviewStore();

  // Scroll to bottom when currentPage changes to avoid pagination row jumping around between page changes.
  useEffect(() => {
    setTimeout(() => {
      const scrollContainer = document.getElementById('features-scroll-container');
      if (scrollContainer) {
        scrollContainer.scrollTo({ top: scrollContainer.scrollHeight, behavior: "auto" });
      } else {
        window.scrollTo({ top: document.body.scrollHeight, behavior: "auto" });
      }
    }, 10);
  }, [currentPage]);

  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center mt-6 space-x-2 mb-20">
      {/* Previous Button */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
        disabled={currentPage === 1}
        className="flex items-center gap-1"
      >
        <ChevronLeft className="h-4 w-4" />
        <span className="hidden sm:inline">Previous</span>
      </Button>

      {/* Page Numbers */}
      <div className="flex items-center space-x-1">
        {(() => {
          const pages = [];
          if (totalPages <= 5) {
            for (let i = 1; i <= totalPages; i++) {
              pages.push(
                <Button
                  key={i}
                  variant={currentPage === i ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(i)}
                  className="h-8 w-8"
                >
                  {i}
                </Button>
              );
            }
          } else {
            // Always show first page
            pages.push(
              <Button
                key={1}
                variant={currentPage === 1 ? "default" : "outline"}
                size="sm"
                onClick={() => setCurrentPage(1)}
                className="h-8 w-8"
              >
                1
              </Button>
            );
            // Show ellipsis if needed
            if (currentPage > 3) {
              pages.push(<span key="start-ellipsis" className="px-2">...</span>);
            }
            // Show middle pages
            let start = Math.max(2, currentPage - 1);
            let end = Math.min(totalPages - 1, currentPage + 1);
            if (currentPage <= 3) {
              start = 2;
              end = 4;
            }
            if (currentPage >= totalPages - 2) {
              start = totalPages - 3;
              end = totalPages - 1;
            }
            for (let i = start; i <= end; i++) {
              if (i > 1 && i < totalPages) {
                pages.push(
                  <Button
                    key={i}
                    variant={currentPage === i ? "default" : "outline"}
                    size="sm"
                    onClick={() => setCurrentPage(i)}
                    className="h-8 w-8"
                  >
                    {i}
                  </Button>
                );
              }
            }
            // Show ellipsis if needed
            if (currentPage < totalPages - 2) {
              pages.push(<span key="end-ellipsis" className="px-2">...</span>);
            }
            // Always show last page
            pages.push(
              <Button
                key={totalPages}
                variant={currentPage === totalPages ? "default" : "outline"}
                size="sm"
                onClick={() => setCurrentPage(totalPages)}
                className="h-8 w-8"
              >
                {totalPages}
              </Button>
            );
          }
          return pages;
        })()}
      </div>

      {/* Next Button */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
        disabled={currentPage === totalPages}
        className="flex items-center gap-1"
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
};

export default PaginationRow;
