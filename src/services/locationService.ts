
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { getCurrentUser } from "@/services/supabaseHelpers";
import { listPhotoFiles, removePhotoFiles } from "@/services/attachmentService";

export interface Location {
 id: string;
 name: string;
 description?: string | null;
 parent_id?: string | null;
 image_url?: string | null;
 latitude?: number | null;
 longitude?: number | null;
 weather_alerts_enabled?: boolean;
 company_id?: string | null;
 created_at: string;
 updated_at: string;
}

export interface LocationWithChildren extends Location {
 children?: LocationWithChildren[];
}

export interface CreateLocationData {
 name: string;
 description?: string | null;
 parent_id?: string | null;
 image_url?: string | null;
}

export const fetchLocations = async (): Promise<Location[]> => {
 try {
 const { data, error } = await supabase
 .from('locations')
 .select('*')
 .order('name');

 if (error) {
 console.error('Error fetching locations:', error);
 toast.error('Failed to fetch locations');
 throw error;
 }

 return data || [];
 } catch (error) {
 console.error('Error in fetchLocations:', error);
 throw error;
 }
};

// Alias for compatibility with existing code
export const getAllLocations = fetchLocations;

export const getLocationById = async (id: string): Promise<Location | null> => {
 try {
 const { data, error } = await supabase
 .from('locations')
 .select('*')
 .eq('id', id)
 .maybeSingle();

 if (error) {
 console.error('Error fetching location:', error);
 throw error;
 }

 return data;
 } catch (error) {
 console.error('Error in getLocationById:', error);
 throw error;
 }
};

export const getLocationPath = async (id: string): Promise<string> => {
 try {
 const locations = await fetchLocations();
 const locationMap = new Map(locations.map(loc => [loc.id, loc]));
 
 const buildPath = (locationId: string): string[] => {
 const location = locationMap.get(locationId);
 if (!location) return [];
 
 const path = [location.name];
 if (location.parent_id) {
 path.unshift(...buildPath(location.parent_id));
 }
 return path;
 };
 
 return buildPath(id).join(' > ');
 } catch (error) {
 console.error('Error in getLocationPath:', error);
 return '';
 }
};

export const createLocation = async (locationData: CreateLocationData): Promise<Location> => {
 try {
 const user = await getCurrentUser();
 if (!user) {
 toast.error('You must be signed in to create a location.');
 throw new Error('Not authenticated');
 }
 const { data: profile, error: profileError } = await supabase
 .from('profiles')
 .select('company_id')
 .eq('id', user.id)
 .maybeSingle();
 if (profileError) throw profileError;
 if (!profile?.company_id) {
 toast.error('Your account is not linked to a company.');
 throw new Error('Missing company');
 }

 const { data, error } = await supabase
 .from('locations')
 .insert([{ ...locationData, company_id: profile.company_id }])
 .select()
 .single();

 if (error) {
 console.error('Error creating location:', error);
 toast.error('Failed to create location');
 throw error;
 }

 toast.success('Location created successfully');
 return data;
 } catch (error) {
 console.error('Error in createLocation:', error);
 throw error;
 }
};

export const updateLocation = async (id: string, updates: Partial<CreateLocationData>): Promise<Location> => {
 try {
 const { data, error } = await supabase
 .from('locations')
 .update(updates)
 .eq('id', id)
 .select()
 .single();

 if (error) {
 console.error('Error updating location:', error);
 toast.error('Failed to update location');
 throw error;
 }

 toast.success('Location updated successfully');
 return data;
 } catch (error) {
 console.error('Error in updateLocation:', error);
 throw error;
 }
};

export const deleteLocation = async (id: string): Promise<void> => {
 try {
 // Get the current user's company_id
 const user = await getCurrentUser();
 if (!user) {
 toast.error('User not authenticated');
 throw new Error('User not authenticated');
 }

 const { data: profile } = await supabase
 .from('profiles')
 .select('company_id')
 .eq('id', user.id)
 .single();

 if (!profile?.company_id) {
 toast.error('User company not found');
 throw new Error('User company not found');
 }

 // Check for child locations in user's company
 const { data: childLocations, error: childError } = await supabase
 .from('locations')
 .select('id')
 .eq('parent_id', id)
 .eq('company_id', profile.company_id);

 if (childError) {
 console.error('Error checking child locations:', childError);
 toast.error('Failed to check location dependencies');
 throw childError;
 }

 if (childLocations && childLocations.length > 0) {
 toast.error('Cannot delete location with sub-locations. Please delete or move child locations first.');
 throw new Error('Location has child locations');
 }

 // Check for assets referencing this location in user's company
 const { data: assets, error: assetsError } = await supabase
 .from('assets')
 .select('id')
 .eq('location_id', id)
 .eq('company_id', profile.company_id);

 if (assetsError) {
 console.error('Error checking location assets:', assetsError);
 toast.error('Failed to check location dependencies');
 throw assetsError;
 }

 if (assets && assets.length > 0) {
 toast.error('Cannot delete location with assets. Please move or delete assets first.');
 throw new Error('Location has associated assets');
 }

 // Proceed with deletion if no dependencies
 const photoFiles = await listPhotoFiles("location", id);
 const { error } = await supabase
 .from('locations')
 .delete()
 .eq('id', id)
 .eq('company_id', profile.company_id);

 if (error) {
 console.error('Error deleting location:', error);
 toast.error('Failed to delete location');
 throw error;
 }

 await removePhotoFiles(photoFiles);
 toast.success('Location deleted successfully');
 } catch (error) {
 console.error('Error in deleteLocation:', error);
 throw error;
 }
};

export const buildLocationHierarchy = (locations: Location[]): LocationWithChildren[] => {
 const locationMap = new Map<string, LocationWithChildren>();
 const rootLocations: LocationWithChildren[] = [];

 // Create a map of all locations
 locations.forEach(location => {
 locationMap.set(location.id, { ...location, children: [] });
 });

 // Build the hierarchy
 locations.forEach(location => {
 const locationWithChildren = locationMap.get(location.id)!;
 
 if (location.parent_id) {
 const parent = locationMap.get(location.parent_id);
 if (parent) {
 parent.children = parent.children || [];
 parent.children.push(locationWithChildren);
 }
 } else {
 rootLocations.push(locationWithChildren);
 }
 });

 return rootLocations;
};

export const searchLocations = (locations: Location[], query: string): Location[] => {
 if (!query.trim()) return locations;
 
 const searchTerm = query.toLowerCase();
 return locations.filter(location => 
 location.name.toLowerCase().includes(searchTerm) ||
 (location.description && location.description.toLowerCase().includes(searchTerm))
 );
};

export const filterLocationsByParent = (locations: Location[], parentId: string): Location[] => {
 if (parentId === 'all') return locations;
 return locations.filter(location => location.parent_id === parentId);
};

export const getAssetsByLocationId = async (locationId: string): Promise<{ id: string; name: string; description?: string | null; status: string }[]> => {
 try {
 const { data, error } = await supabase
 .from('assets')
 .select('id, name, description, status')
 .eq('location_id', locationId);
 if (error) throw error;
 return data || [];
 } catch (error) {
 console.error('Error in getAssetsByLocationId:', error);
 throw error;
 }
};

export const getSubLocationsByParentId = async (parentId: string): Promise<Location[]> => {
 try {
 const { data, error } = await supabase
 .from('locations')
 .select('*')
 .eq('parent_id', parentId)
 .order('name');
 if (error) throw error;
 return data || [];
 } catch (error) {
 console.error('Error in getSubLocationsByParentId:', error);
 throw error;
 }
};

export const getWorkOrderCountByLocationId = async (locationId: string): Promise<number> => {
 try {
 const { data, error } = await supabase
 .from('work_orders')
 .select('id, assets!inner(location_id)')
 .eq('assets.location_id', locationId);
 if (error) throw error;
 return (data || []).length;
 } catch (error) {
 console.error('Error in getWorkOrderCountByLocationId:', error);
 return 0;
 }
};

export const filterLocationsByDate = (locations: Location[], dateFilter: string): Location[] => {
 if (dateFilter === 'all') return locations;

 const now = new Date();
 const filterDate = new Date();
 
 switch (dateFilter) {
 case 'today':
 filterDate.setHours(0, 0, 0, 0);
 break;
 case 'week':
 filterDate.setDate(now.getDate() - 7);
 break;
 case 'month':
 filterDate.setMonth(now.getMonth() - 1);
 break;
 default:
 return locations;
 }
 
 return locations.filter(location => 
 new Date(location.created_at) >= filterDate
 );
};
