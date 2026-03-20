'use client';

import { useState } from 'react';

export default function TestApiPage() {
  const [result, setResult] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const testDirectFetch = async () => {
    setLoading(true);
    setResult('Testing direct fetch to backend...\n');
    
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';
      const apiKey = process.env.NEXT_PUBLIC_API_KEY || 'devKey123';
      
      setResult(prev => prev + `API URL: ${apiUrl}\n`);
      setResult(prev => prev + `API Key: ${apiKey}\n\n`);
      
      const url = `${apiUrl}/validation/auth/login`;
      setResult(prev => prev + `Calling: ${url}\n\n`);
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': apiKey,
        },
        body: JSON.stringify({
          email: 'admin@validation.com',
          password: 'admin123'
        }),
      });
      
      setResult(prev => prev + `Response Status: ${response.status} ${response.statusText}\n`);
      
      const text = await response.text();
      setResult(prev => prev + `Response Body:\n${text}\n`);
      
      try {
        const json = JSON.parse(text);
        setResult(prev => prev + `\nParsed JSON:\n${JSON.stringify(json, null, 2)}\n`);
      } catch (e) {
        setResult(prev => prev + `\nFailed to parse as JSON\n`);
      }
      
    } catch (error) {
      setResult(prev => prev + `\nError: ${error instanceof Error ? error.message : String(error)}\n`);
      if (error instanceof Error && error.stack) {
        setResult(prev => prev + `Stack: ${error.stack}\n`);
      }
    } finally {
      setLoading(false);
    }
  };

  const testViaApiRoute = async () => {
    setLoading(true);
    setResult('Testing via Next.js API route...\n');
    
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'admin@validation.com',
          password: 'admin123'
        }),
      });
      
      setResult(prev => prev + `Response Status: ${response.status} ${response.statusText}\n`);
      
      const text = await response.text();
      setResult(prev => prev + `Response Body:\n${text}\n`);
      
      try {
        const json = JSON.parse(text);
        setResult(prev => prev + `\nParsed JSON:\n${JSON.stringify(json, null, 2)}\n`);
      } catch (e) {
        setResult(prev => prev + `\nFailed to parse as JSON\n`);
      }
      
    } catch (error) {
      setResult(prev => prev + `\nError: ${error instanceof Error ? error.message : String(error)}\n`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">API Connection Test</h1>
        
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Environment Variables</h2>
          <pre className="bg-gray-100 p-4 rounded text-sm">
            NEXT_PUBLIC_API_URL: {process.env.NEXT_PUBLIC_API_URL || 'Not set'}{'\n'}
            NEXT_PUBLIC_API_KEY: {process.env.NEXT_PUBLIC_API_KEY || 'Not set'}
          </pre>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Test Options</h2>
          <div className="space-x-4">
            <button
              onClick={testDirectFetch}
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
            >
              Test Direct Fetch to Backend
            </button>
            <button
              onClick={testViaApiRoute}
              disabled={loading}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400"
            >
              Test Via Next.js API Route
            </button>
          </div>
        </div>
        
        {result && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Results</h2>
            <pre className="bg-gray-900 text-green-400 p-4 rounded text-sm overflow-auto max-h-96">
              {result}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
