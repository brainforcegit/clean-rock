import React, { useState, useEffect } from 'react';
import { Modal, Box, Typography, Button, Chip, IconButton } from '@mui/material';
import { Close as CloseIcon, LocalFireDepartment, Bolt } from '@mui/icons-material'; // Assuming these icons are suitable

interface UpgradePopupProps {
  open: boolean;
  onClose: () => void;
  onUpgrade: () => void; // Callback for when the user clicks "Continue"
}

const UpgradePopup: React.FC<UpgradePopupProps> = ({ open, onClose, onUpgrade }) => {
  const [timeLeft, setTimeLeft] = useState(24 * 60 * 60 - 1); // 23:59:59 in seconds

  useEffect(() => {
    if (!open) return;

    if (timeLeft <= 0) return;

    const timerId = setInterval(() => {
      setTimeLeft((prevTime) => prevTime - 1);
    }, 1000);

    return () => clearInterval(timerId);
  }, [timeLeft, open]);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleContinue = () => {
    onUpgrade();
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      aria-labelledby="upgrade-modal-title"
      aria-describedby="upgrade-modal-description"
      sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <Box
        sx={{
          bgcolor: '#1a1a1a', // Dark background similar to Tinder
          color: 'white',
          borderRadius: '16px',
          p: 3,
          width: '90%',
          maxWidth: '400px',
          boxShadow: 24,
          position: 'relative',
          textAlign: 'center',
        }}
      >
        <IconButton
          aria-label="close"
          onClick={onClose}
          sx={{
            position: 'absolute',
            right: 8,
            top: 8,
            color: 'grey.500',
          }}
        >
          <CloseIcon />
        </IconButton>

        <Typography id="upgrade-modal-title" variant="h4" component="h2" sx={{ fontWeight: 'bold', mb: 1 }}>
          Upgrade to Gold, get a free one-time Boost!
        </Typography>

        <Box sx={{ bgcolor: '#4a0072', p: 1.5, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            1 Free Boost on us!
          </Typography>
          <Bolt sx={{ fontSize: 30, color: '#ff4081' }} />
        </Box>

        <Chip label="What's included" sx={{ bgcolor: 'rgba(255,255,255,0.1)', color: 'white', mb: 2 }} />

        <Box sx={{ textAlign: 'left', mb: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <LocalFireDepartment sx={{ color: '#ffd700', mr: 1 }} />
              <Typography variant="body1" sx={{ fontWeight: 'bold' }}>Our App Gold</Typography>
            </Box>
            <Typography variant="body1" sx={{ fontWeight: 'bold' }}>$17.99/wk</Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Bolt sx={{ color: '#c000ff', mr: 1 }} />
              <Typography variant="body1" sx={{ fontWeight: 'bold' }}>1 Boost</Typography>
            </Box>
            <Typography variant="body1" sx={{ fontWeight: 'bold', color: '#00e676' }}>Free</Typography>
          </Box>
        </Box>
        
        <Typography variant="caption" sx={{ display: 'block', color: 'grey.400', mb: 2, px:1 }}>
          By tapping Continue, you will be charged, your subscription will auto-renew for the same price and package length until you cancel via App Store settings, and you agree to our <Typography component="span" sx={{ color: 'primary.main', textDecoration: 'underline', cursor: 'pointer' }}>Terms</Typography>.
        </Typography>

        <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
          Offer ends in {formatTime(timeLeft)}
        </Typography>

        <Button 
          variant="contained"
          fullWidth
          onClick={handleContinue}
          sx={{
            bgcolor: '#c000ff', // Purple button
            color: 'white',
            py: 1.5,
            fontSize: '1.1rem',
            fontWeight: 'bold',
            borderRadius: '25px',
            '&:hover': {
              bgcolor: '#a000d0',
            }
          }}
        >
          Continue - $17.99 total
        </Button>
      </Box>
    </Modal>
  );
};

export default UpgradePopup; 