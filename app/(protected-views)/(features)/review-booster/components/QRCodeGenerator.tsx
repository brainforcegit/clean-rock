'use client'

import { useState, useEffect } from 'react'
import QRCode from 'qrcode'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Download, Copy, Check } from 'lucide-react'
import { toast } from 'sonner'

interface QRCodeGeneratorProps {
  campaignId: string
  businessName: string
}

export function QRCodeGenerator({ campaignId, businessName }: QRCodeGeneratorProps) {
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  // Generate the collection page URL
  const collectionUrl = `${process.env.NEXT_PUBLIC_APP_URL || window.location.origin}/review/collect/${campaignId}`

  useEffect(() => {
    generateQRCode()
  }, [campaignId])

  const generateQRCode = async () => {
    try {
      setLoading(true)
      // Generate QR code with custom options
      const url = await QRCode.toDataURL(collectionUrl, {
        width: 400,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        },
        errorCorrectionLevel: 'H'
      })
      setQrCodeUrl(url)
    } catch (error) {
      console.error('Error generating QR code:', error)
      toast.error('Failed to generate QR code')
    } finally {
      setLoading(false)
    }
  }

  const downloadQRCode = () => {
    if (!qrCodeUrl) return

    const link = document.createElement('a')
    link.href = qrCodeUrl
    link.download = `${businessName.replace(/\s+/g, '-')}-review-qr-code.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('QR code downloaded successfully')
  }

  const copyCollectionUrl = async () => {
    try {
      await navigator.clipboard.writeText(collectionUrl)
      setCopied(true)
      toast.success('Collection URL copied to clipboard')
      
      // Reset the copied state after 2 seconds
      setTimeout(() => {
        setCopied(false)
      }, 2000)
    } catch (error) {
      toast.error('Failed to copy URL')
    }
  }

  if (loading) {
    return (
      <Card className="p-6">
        <div className="animate-pulse">
          <div className="w-64 h-64 bg-gray-200 rounded-lg mx-auto"></div>
        </div>
      </Card>
    )
  }

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="text-left">
          <h3 className="text-lg font-semibold mb-2">QR Code for In-Person Collection</h3>
          <p className="text-sm text-muted-foreground">
            Customers can scan this code to leave their email/phone for review reminders
          </p>
        </div>

        <div className="flex flex-col lg:flex-row items-start gap-6">
          {qrCodeUrl && (
            <div className="flex-shrink-0">
              <img
                src={qrCodeUrl}
                alt="Review collection QR code"
                className="w-80 h-80 border-2 border-gray-200 rounded-lg"
              />
            </div>
          )}

          <div className="flex-1 space-y-4">
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  onClick={downloadQRCode}
                  className="flex-1"
                  variant="outline"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download QR Code
                </Button>
                <Button
                  onClick={copyCollectionUrl}
                  className={`flex-1 transition-all duration-200 ${
                    copied 
                      ? 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600' 
                      : ''
                  }`}
                  variant={copied ? "default" : "outline"}
                >
                  {copied ? (
                    <Check className="w-4 h-4 mr-2" />
                  ) : (
                    <Copy className="w-4 h-4 mr-2" />
                  )}
                  {copied ? 'Copied' : 'Copy Link'}
                </Button>
              </div>

              <div className="p-3 bg-muted rounded-lg">
                <a
                  href={collectionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-mono break-all text-blue-600 hover:underline"
                >
                  {collectionUrl}
                </a>
              </div>
            </div>

            <div className="text-sm text-muted-foreground">
              <p className="font-semibold mb-1">How to use:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Print and display at your business location</li>
                <li>Include in receipts or invoices</li>
                <li>Share digitally with customers</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </Card>
  )
}