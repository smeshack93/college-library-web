import { useEffect, useState } from 'react';
import { api } from '../api';

interface BrandingData {
  institution_name: string;
  logo_image_url?: string;
  banner_image_url?: string;
}

interface Props {
  userType?: 'student' | 'librarian';
}

export default function InstitutionBranding({ userType = 'student' }: Props) {
  const [branding, setBranding] = useState<BrandingData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchBranding = async () => {
      try {
        const endpoint = userType === 'librarian' 
          ? '/api/librarian/institution-branding' 
          : '/api/user/institution-branding';
          
        const { data } = await api.get(endpoint);
        if (data.success && data.data) {
          setBranding(data.data);
        }
      } catch (err) {
        console.error('Failed to load institution branding', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchBranding();
  }, [userType]);

  if (isLoading) {
    return <div className="animate-pulse h-16 bg-gray-100 rounded-xl mb-4" />;
  }

  if (!branding || (!branding.logo_image_url && !branding.banner_image_url)) {
    return null; // Falls back cleanly if no branding row exists
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-6 flex items-center gap-4">
      {branding.logo_image_url ? (
        <img 
          src={branding.logo_image_url} 
          alt={branding.institution_name} 
          className="w-14 h-14 object-contain rounded-lg border bg-gray-50 p-1" 
        />
      ) : (
        <div className="w-14 h-14 bg-brand-navy text-white rounded-lg flex items-center justify-center font-bold text-lg">
          {branding.institution_name ? branding.institution_name.charAt(0) : 'CL'}
        </div>
      )}
      
      <div>
        <h3 className="font-bold text-gray-800 text-base">{branding.institution_name}</h3>
        <p className="text-xs text-gray-500">Official Institution Library Portal</p>
      </div>
    </div>
  );
}
