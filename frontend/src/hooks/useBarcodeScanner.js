import { useEffect, useRef } from 'react';

/**
 * Custom hook to capture HID Barcode Scanner input.
 * Hardware scanners emulate keyboards, typically sending keystrokes very rapidly (<50ms).
 * 
 * @param {Function} onScanSuccess - Callback triggered when a barcode is successfully scanned.
 * @param {number} debounceTime - The window in ms to wait for rapid keystrokes before resetting (default: 50ms).
 */
export const useBarcodeScanner = (onScanSuccess, debounceTime = 50) => {
  const buffer = useRef('');
  const timeoutId = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignore keys with modifiers (Ctrl, Alt, Meta) to prevent overriding standard shortcuts
      if (e.ctrlKey || e.altKey || e.metaKey) return;

      // Handle the 'Enter' key, which is standard termination for barcode scanners
      if (e.key === 'Enter') {
        if (buffer.current.length > 3) { // Arbitrary minimum length for a valid barcode
          e.preventDefault(); // Prevent accidental form submissions
          onScanSuccess(buffer.current);
        }
        // Reset buffer
        buffer.current = '';
        clearTimeout(timeoutId.current);
        return;
      }

      // Only accept printable characters
      if (e.key.length === 1) {
        buffer.current += e.key;
        
        // Reset the timeout on every keypress
        clearTimeout(timeoutId.current);
        
        // If no new key arrives within the debounce window, it might have been manual typing.
        // We clear the buffer to prepare for the next potential scan.
        timeoutId.current = setTimeout(() => {
          buffer.current = '';
        }, debounceTime);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(timeoutId.current);
    };
  }, [onScanSuccess, debounceTime]);
};
