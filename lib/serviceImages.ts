// lib/serviceImages.ts
// Category-based service images.
// Every service in a category shows that category's photo.

export const serviceImages: Record<string, string> = {
  Technology: "/images/services/technology.jpg",
  "Home Services": "/images/services/home.jpg",
  "Design & Creative": "/images/services/design.jpg",
  Education: "/images/services/education.jpg",
  Beauty: "/images/services/beauty.jpg",
  Automotive: "/images/services/automotive.jpg",
  Events: "/images/services/events.jpg",
  "Business Services": "/images/services/business.jpg",
};

export function getServiceImage(category: string): string {
  return serviceImages[category] ?? "/images/services/technology.jpg";
}