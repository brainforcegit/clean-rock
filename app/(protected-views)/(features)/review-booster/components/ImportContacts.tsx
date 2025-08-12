'use client'

import { useState } from 'react'
import { useDropzone } from 'react-dropzone'
import Papa from 'papaparse'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { UploadCloud, Download, X, Mail, Upload } from 'lucide-react'
import { ReviewBoosterService, ApiError } from '@/lib/api/generated'

interface ImportContactsProps {
  campaignId: string
  isOpen: boolean
  onClose: () => void
  onContactsImported: () => void
}

const isValidEmail = (email: string): boolean => {
  if (!email) return false
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export function ImportContacts({ campaignId, isOpen, onClose, onContactsImported }: ImportContactsProps) {
  const [importMode, setImportMode] = useState<'csv' | 'manual'>('csv')
  const [file, setFile] = useState<File | null>(null)
  const [emailText, setEmailText] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  const onDrop = (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const selectedFile = acceptedFiles[0]
      if (selectedFile.type === 'text/csv' || selectedFile.name.endsWith('.csv')) {
        setFile(selectedFile)
      } else {
        toast.error('Invalid file type. Please upload a CSV file.')
      }
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    multiple: false,
  })

  const handleDownloadSample = () => {
    const sampleData = [
      { customer_name: 'John Doe', email: 'john.doe@example.com' },
      { customer_name: 'Jane Smith', email: 'jane.smith@example.com' },
    ]
    const csv = Papa.unparse(sampleData)
    const blob = new Blob([csv], { type: 'text/csv;charset-utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.setAttribute('download', 'sample_contacts.csv')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleImportEmails = async () => {
    if (!emailText.trim()) {
      toast.error('Please enter at least one email address.')
      return
    }

    setIsUploading(true)
    setProgress(0)

    // Parse emails - support comma, semicolon, space, and newline separation
    const emailList = emailText
      .split(/[,;\n\r\s]+/)
      .map(email => email.trim())
      .filter(email => email.length > 0)

    const totalEmails = emailList.length
    const importErrors: string[] = []

    for (let i = 0; i < totalEmails; i++) {
      const email = emailList[i]
      
      if (!isValidEmail(email)) {
        importErrors.push(`Invalid email: ${email}`)
        setProgress(((i + 1) / totalEmails) * 100)
        continue
      }

      try {
        await ReviewBoosterService.reviewBoosterCollectCreate(campaignId, {
          campaign: campaignId,
          customer_name: email.split('@')[0], // Use part before @ as name
          email: email,
          email_consent: true,
          sms_consent: false,
          via_csv: true,  // Manual email import counts as CSV-like import
        })
      } catch (error) {
        console.error(`Failed to import email: ${email}`, error)
        
        let errorMessage = `Failed to import: ${email}`
        if (error instanceof ApiError) {
          if (error.body && typeof error.body === 'object' && Object.keys(error.body).length > 0) {
            const fieldErrors = Object.entries(error.body).map(([field, messages]) => 
              `${field}: ${(Array.isArray(messages) ? messages.join(', ') : String(messages))}`
            ).join('; ');
            errorMessage += ` - ${fieldErrors}`
          }
        }
        importErrors.push(errorMessage)
      }
      setProgress(((i + 1) / totalEmails) * 100)
    }

    setIsUploading(false)

    if (importErrors.length > 0) {
      const errorSummary = `Import completed with ${importErrors.length} error(s). Please review:
${importErrors.slice(0, 5).join('\n')}
${importErrors.length > 5 ? `...and ${importErrors.length - 5} more.` : ''}`;
      toast.error(errorSummary, { duration: 10000 })
    } else {
      toast.success('Emails imported successfully.')
    }
    
    onContactsImported()
    onClose()
    setEmailText('')
  }

  const handleImportCSV = async () => {
    if (!file) {
      toast.error('Please select a file to import.')
      return
    }

    setIsUploading(true)
    setProgress(0)

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const parsedContacts = results.data as { customer_name: string; email?: string }[]
        const contacts = parsedContacts.filter(c => c.customer_name || c.email)
        const totalContacts = contacts.length
        const importErrors: string[] = []

        if (totalContacts === 0) {
          toast.error("CSV file is empty or contains no valid data.")
          setIsUploading(false)
          return
        }

        for (let i = 0; i < totalContacts; i++) {
          const contact = contacts[i]
          const rowNumber = i + 2

          const trimmedEmail = (contact.email || '').trim()
          if (!trimmedEmail) {
            importErrors.push(`Row ${rowNumber} (${contact.customer_name || 'Unnamed'}): Email is missing. This contact will be skipped.`)
            setProgress(((i + 1) / totalContacts) * 100)
            continue
          }
          if (!isValidEmail(trimmedEmail)) {
            importErrors.push(`Row ${rowNumber} (${contact.customer_name || 'Unnamed'}): Email '${contact.email}' is invalid. This contact will be skipped.`)
            setProgress(((i + 1) / totalContacts) * 100)
            continue
          }

          const trimmedCustomerName = (contact.customer_name || '').trim()
          if (!trimmedCustomerName) {
            importErrors.push(`Row ${rowNumber} (Email: ${trimmedEmail}): Customer name is missing. This contact will be skipped.`)
            setProgress(((i + 1) / totalContacts) * 100)
            continue
          }

          try {
            await ReviewBoosterService.reviewBoosterCollectCreate(campaignId, {
              campaign: campaignId,
              customer_name: trimmedCustomerName,
              email: trimmedEmail,
              email_consent: true,
              sms_consent: false,
              via_csv: true,  // CSV import
            })
          } catch (error) {
            console.error(`Failed to import contact: ${trimmedCustomerName}`, error)
            
            let errorMessage = `Row ${rowNumber} (${trimmedCustomerName}): Failed to import.`
            if (error instanceof ApiError) {
              if (error.body && typeof error.body === 'object' && Object.keys(error.body).length > 0) {
                const fieldErrors = Object.entries(error.body).map(([field, messages]) => 
                  `${field}: ${(Array.isArray(messages) ? messages.join(', ') : String(messages))}`
                ).join('; ');
                errorMessage += ` Reason: ${fieldErrors}`
              } else if (error.message) {
                 errorMessage += ` Reason: ${error.statusText || 'Unknown API Error'} (${error.status || 'N/A'})`
              }
            } else if (error instanceof Error) {
              errorMessage += ` Error: ${error.message}`
            }
            importErrors.push(errorMessage)
          }
          setProgress(((i + 1) / totalContacts) * 100)
        }

        setIsUploading(false)

        if (importErrors.length > 0) {
          const errorSummary = `Import completed with ${importErrors.length} error(s). Please review:
${importErrors.slice(0, 5).join('\n')}
${importErrors.length > 5 ? `...and ${importErrors.length - 5} more.` : ''}`;
          toast.error(errorSummary, { duration: 10000 })
        } else {
          toast.success('Contacts imported successfully.')
        }
        onContactsImported()
        onClose()
        setFile(null)
      },
      error: (error) => {
        setIsUploading(false)
        toast.error(`Error parsing CSV file: ${error.message}`)
      },
    })
  }

  const removeFile = () => {
    setFile(null)
  }

  const handleModeSwitch = (mode: 'csv' | 'manual') => {
    setImportMode(mode)
    setFile(null)
    setEmailText('')
  }

  const getEmailCount = () => {
    if (!emailText.trim()) return 0
    return emailText
      .split(/[,;\n\r\s]+/)
      .map(email => email.trim())
      .filter(email => email.length > 0 && isValidEmail(email)).length
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg p-6">
        <DialogHeader className="space-y-1 pb-4">
          <DialogTitle className="text-lg font-medium text-gray-900">
            {importMode === 'csv' ? 'Import members with CSV file' : 'Import members with emails'}
          </DialogTitle>
        </DialogHeader>
        
        {importMode === 'csv' ? (
          <div className="space-y-6">
            {/* Step 1 */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gray-900 text-xs font-medium text-white">
                  1
                </span>
                <h3 className="text-sm font-medium text-gray-900">Download the template</h3>
              </div>
              <p className="ml-7 text-sm text-gray-600">
                Use this template with <span className="font-medium">predefined columns</span>,<br />
                and plug in your member data.
              </p>
              <div className="ml-7">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadSample}
                  className="h-8 text-xs border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  Download template
                </Button>
              </div>
            </div>

            {/* Step 2 */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gray-900 text-xs font-medium text-white">
                  2
                </span>
                <h3 className="text-sm font-medium text-gray-900">Import CSV</h3>
              </div>
              <p className="ml-7 text-sm text-gray-600">
                Once you've filled out the CSV, import it.
              </p>
              
              <div className="ml-7">
                {!file ? (
                  <div
                    {...getRootProps()}
                    className={`relative cursor-pointer rounded-md border-2 border-dashed border-gray-300 bg-white px-6 py-8 text-center transition-colors hover:border-gray-400 ${
                      isDragActive ? 'border-blue-500 bg-blue-50' : ''
                    }`}
                  >
                    <input {...getInputProps()} />
                    <div className="space-y-2">
                      <p className="text-sm text-gray-900">
                        <span className="font-medium">Drag your CSV file here or</span>
                      </p>
                      <p className="text-sm text-blue-600 underline">
                        choose it from your computer
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between rounded-md border border-gray-200 bg-gray-50 p-3">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded bg-green-100 flex items-center justify-center">
                        <span className="text-green-600 text-xs">📄</span>
                      </div>
                      <span className="text-sm text-gray-700">{file.name}</span>
                    </div>
                    <Button variant="ghost" size="sm" onClick={removeFile} className="h-6 w-6 p-0">
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                )}

                {isUploading && (
                  <div className="mt-3 space-y-2">
                    <Progress value={progress} className="h-1.5" />
                    <p className="text-center text-xs text-gray-500">{Math.round(progress)}% complete</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email-input" className="text-sm font-medium text-gray-900">
                Enter email addresses
              </Label>
              <p className="text-xs text-gray-600">
                Enter email addresses separated by commas, spaces, or new lines.
              </p>
              <Textarea
                id="email-input"
                placeholder="john@example.com, jane@example.com&#10;mike@example.com"
                value={emailText}
                onChange={(e) => setEmailText(e.target.value)}
                className="min-h-[120px] text-sm"
                disabled={isUploading}
              />
              {emailText.trim() && (
                <p className="text-xs text-gray-500">
                  {getEmailCount()} valid email{getEmailCount() !== 1 ? 's' : ''} found
                </p>
              )}
            </div>

            {isUploading && (
              <div className="space-y-2">
                <Progress value={progress} className="h-1.5" />
                <p className="text-center text-xs text-gray-500">{Math.round(progress)}% complete</p>
              </div>
            )}
          </div>
        )}

        <div className="pt-4">
          <div className="mb-4">
            <button 
              onClick={() => handleModeSwitch(importMode === 'csv' ? 'manual' : 'csv')}
              className="text-sm text-blue-600 hover:underline flex items-center gap-1"
            >
              {importMode === 'csv' ? (
                <>
                  <Mail className="h-3 w-3" />
                  Enter emails instead
                </>
              ) : (
                <>
                  <Upload className="h-3 w-3" />
                  Upload CSV instead
                </>
              )}
            </button>
          </div>
          
          <DialogFooter className="flex-row justify-end p-0">
            <Button 
              variant="outline" 
              onClick={onClose} 
              disabled={isUploading}
              className=" px-3 text-sm border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </Button>
            <Button 
              onClick={importMode === 'csv' ? handleImportCSV : handleImportEmails} 
              disabled={(importMode === 'csv' ? !file : !emailText.trim()) || isUploading}
              className=" px-3 text-sm bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isUploading ? 'Importing...' : 'Continue'}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}