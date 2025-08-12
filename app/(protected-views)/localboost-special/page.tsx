"use client"; // If you're using React hooks like useState

import React, { useState } from 'react';
import UpgradePopup from './components/UpgradePopup';
import Button from '@mui/material/Button'; // Or your preferred button component
import Typography from '@mui/material/Typography';
import Container from '@mui/material/Container';
import Box from '@mui/material/Box';

export default function LocalBoostSpecialPage() {
  const [isUpgradePopupOpen, setIsUpgradePopupOpen] = useState(false);

  const handleOpenPopup = () => {
    setIsUpgradePopupOpen(true);
  };

  const handleClosePopup = () => {
    setIsUpgradePopupOpen(false);
  };

  const handleUpgrade = () => {
    // Add your logic for when the user clicks "Continue" in the popup
    console.log("Upgrade action initiated!");
    // For example, redirect to a payment page or call an API
  };

  return (
    <Container maxWidth="md">
      <Box sx={{ my: 4, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Typography variant="h3" component="h1" gutterBottom>
          LocalBoost Special Offer Page
        </Typography>
        <Typography variant="body1" gutterBottom>
          Welcome to our special offer page! Click the button below to see the upgrade options.
        </Typography>
        <Button variant="contained" color="primary" onClick={handleOpenPopup} sx={{ mt: 2 }}>
          Show Upgrade Offer
        </Button>

        <UpgradePopup
          open={isUpgradePopupOpen}
          onClose={handleClosePopup}
          onUpgrade={handleUpgrade}
        />
      </Box>
    </Container>
  );
} 