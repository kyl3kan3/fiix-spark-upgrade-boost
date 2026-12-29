import React from "react";
import { Helmet } from "react-helmet-async";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LocationForm, type LocationFormData } from "@/components/locations/LocationForm";
import { getAvailableLocationParents } from "@/components/locations/locationParentOptions";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import PageContainer from "@/components/shell/PageContainer";
import PageHeader from "@/components/shell/PageHeader";
import {
  fetchLocations,
  getLocationById,
  updateLocation,
} from "@/services/locationService";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const LocationEditPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const locationId = id ?? "";
  const isValidLocationId = UUID_PATTERN.test(locationId);
  const backPath = isValidLocationId ? `/locations/${locationId}` : "/locations";

  const locationQuery = useQuery({
    queryKey: ["location", locationId],
    queryFn: () => getLocationById(locationId),
    enabled: isValidLocationId,
  });

  const locationsQuery = useQuery({
    queryKey: ["locations"],
    queryFn: fetchLocations,
    enabled: isValidLocationId,
  });

  const updateMutation = useMutation({
    mutationFn: (data: LocationFormData) =>
      updateLocation(locationId, {
        name: data.name,
        description: data.description ?? null,
        parent_id: data.parent_id ?? null,
        image_url: data.image_url ?? null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["location", locationId] });
      queryClient.invalidateQueries({ queryKey: ["locations"] });
      queryClient.invalidateQueries({ queryKey: ["allLocations"] });
      queryClient.invalidateQueries({ queryKey: ["locationPath"] });
      queryClient.invalidateQueries({ queryKey: ["subLocations"] });
      navigate(`/locations/${locationId}`);
    },
  });

  const backButton = (
    <div className="mx-auto w-full max-w-[1400px] px-4 pt-4 md:px-6 lg:px-8">
      <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-foreground">
        <Link to={backPath}>
          <ArrowLeft className="mr-1 h-4 w-4" />
          {isValidLocationId ? "Back to Location" : "Back to Locations"}
        </Link>
      </Button>
    </div>
  );

  const isLoading = locationQuery.isLoading || locationsQuery.isLoading;
  const hasError = locationQuery.isError || locationsQuery.isError;
  const location = locationQuery.data;

  if (isLoading) {
    return (
      <DashboardLayout>
        {backButton}
        <PageHeader title="Edit Location" description="Loading location details…" />
        <PageContainer className="max-w-3xl">
          <div className="surface-card animate-pulse space-y-4 rounded-lg p-4 sm:p-6">
            <div className="h-4 w-24 rounded bg-muted" />
            <div className="h-10 rounded bg-muted" />
            <div className="h-24 rounded bg-muted" />
            <div className="h-10 rounded bg-muted" />
          </div>
        </PageContainer>
      </DashboardLayout>
    );
  }

  if (hasError) {
    return (
      <DashboardLayout>
        {backButton}
        <PageHeader title="Unable to load location" description="The location details could not be loaded." />
        <PageContainer className="max-w-3xl">
          <div role="alert" className="surface-card rounded-lg p-6 text-center">
            <p className="mb-4 text-sm text-muted-foreground">Check your connection and try again.</p>
            <Button
              variant="outline"
              onClick={() => {
                void locationQuery.refetch();
                void locationsQuery.refetch();
              }}
            >
              Try again
            </Button>
          </div>
        </PageContainer>
      </DashboardLayout>
    );
  }

  if (!isValidLocationId || !location) {
    return (
      <DashboardLayout>
        {backButton}
        <PageHeader
          title="Location not found"
          description="This location may have been removed, or the link may be invalid."
        />
        <PageContainer className="max-w-3xl">
          <Button asChild variant="outline">
            <Link to="/locations">View all locations</Link>
          </Button>
        </PageContainer>
      </DashboardLayout>
    );
  }

  const availableParents = getAvailableLocationParents(
    location.id,
    locationsQuery.data ?? [],
  );

  const handleSubmit = async (data: LocationFormData) => {
    await updateMutation.mutateAsync(data);
  };

  return (
    <DashboardLayout>
      <Helmet>
        <title>Edit {location.name} | MaintenEase</title>
      </Helmet>
      {backButton}
      <PageHeader
        title="Edit Location"
        description={`Update the details for ${location.name}.`}
      />
      <PageContainer className="max-w-3xl">
        <div className="surface-card rounded-lg p-4 sm:p-6">
          <LocationForm
            locations={availableParents}
            initialData={{
              name: location.name,
              description: location.description ?? "",
              parent_id: location.parent_id ?? null,
              image_url: location.image_url ?? null,
            }}
            onSubmit={handleSubmit}
            onCancel={() => navigate(`/locations/${locationId}`)}
            isLoading={updateMutation.isPending}
            mode="edit"
          />
        </div>
      </PageContainer>
    </DashboardLayout>
  );
};

export default LocationEditPage;
