import { readFile } from "fs/promises";
import path from "path";
import { Prisma, ProjectStatus } from "@prisma/client";
import { prisma } from "../src/config/database";
import {
  deletePrivateFile,
  getProjectImageUrl,
  uploadPrivateBuffer,
} from "../src/services/r2Service";

interface LegacyProject {
  id: string;
  title: string;
  category: string;
  shortDescription: string;
  detailedDescription: string;
  tags: string[];
  image: string;
  imageAsset?: string;
  siteURL?: string;
  comingSoon?: boolean;
  isFeatured?: boolean;
}

const legacyProjects: LegacyProject[] = [
  {
    id: "legacy-project-01",
    title: "E-Curuza",
    category: "E-commerce Development",
    shortDescription: "A multi-vendor marketplace in development to help businesses sell online and reach customers.",
    detailedDescription: "E-Curuza is a multi-vendor marketplace we are developing to help businesses sell online. It is being designed to make it easier for customers to shop from different vendors in one place.",
    tags: ["E-commerce", "Marketplace", "Multiple vendors", "Coming Soon"],
    image: "https://ecuruza-staging.netlify.app/assets/logo2--MJbJbWy.png",
    siteURL: "https://ecuruza-staging.netlify.app",
    comingSoon: true,
  },
  {
    id: "legacy-project-02",
    title: "OldFox Tourism Platform",
    category: "Web Applications",
    shortDescription: "A travel platform that helps people explore destinations and manage bookings.",
    detailedDescription: "A travel platform with booking tools and a straightforward dashboard for managing travel experiences.",
    tags: ["Website Design", "Travel", "Bookings", "User Dashboard"],
    image: "https://www.oldfoxtours.com/assets/logo-CcAoAWD-.jpg",
    siteURL: "https://www.oldfoxtours.com",
  },
  {
    id: "legacy-project-03",
    title: "TraumaHelp Rwanda Platform",
    category: "Web Applications",
    shortDescription: "A secure platform where therapists and patients can communicate, book appointments, and share documents.",
    detailedDescription: "A healthcare platform with secure access and tools for managing therapy appointments and sharing documents.",
    tags: ["Healthcare", "Secure Access", "Appointments", "Documents"],
    image: "https://thr.org.rw/assets/logo-tD9r3Hdz.png",
    siteURL: "https://thr.org.rw",
    isFeatured: true,
  },
  {
    id: "legacy-project-04",
    title: "KaryKelly Content Platform",
    category: "Web Applications",
    shortDescription: "A content platform with management tools and a dashboard for keeping information up to date.",
    detailedDescription: "A content platform with a custom backend and tools that make it easier to manage and update information.",
    tags: ["Web Applications", "Dashboard", "Updates", "Performance"],
    image: "",
  },
  {
    id: "legacy-project-05",
    title: "Car Rental Mobile Application",
    category: "Mobile Apps",
    shortDescription: "A mobile app for browsing rental cars, checking availability, and making bookings.",
    detailedDescription: "A car rental app that lets users browse vehicles, check availability, and book through a simple mobile interface.",
    tags: ["Mobile app", "Bookings", "Availability", "Car rental"],
    image: "",
    imageAsset: "project-5.jpg",
  },
  {
    id: "legacy-project-06",
    title: "Car Wash Booking Application",
    category: "Mobile Apps",
    shortDescription: "A booking service that helps users schedule car wash appointments easily.",
    detailedDescription: "A car wash booking app that helps users find a service, choose a time, and manage their appointments.",
    tags: ["Mobile App", "Booking", "Appointments", "Scheduling"],
    image: "",
    imageAsset: "project-6.jpg",
  },
  {
    id: "legacy-project-07",
    title: "Weather Application",
    category: "Mobile Apps",
    shortDescription: "A weather app that provides live updates and changes its look based on day or night.",
    detailedDescription: "A weather app that gives real-time forecasts with themes that automatically adjust between day and night modes.",
    tags: ["Mobile app", "Weather", "Live updates", "Day and night themes"],
    image: "",
    imageAsset: "project-7.jpg",
  },
  {
    id: "legacy-project-08",
    title: "Moor Logo Design",
    category: "Logo Design",
    shortDescription: "A clean, modern logo design featuring bold typography and minimalist aesthetics.",
    detailedDescription: "Custom logo design created for Moor brand, focusing on simplicity and memorability. The design uses strong geometric shapes and a refined color palette to create a professional and timeless brand identity.",
    tags: ["Logo Design", "Brand Identity", "Minimalist", "Vector Art"],
    image: "https://res.cloudinary.com/dxjodwemx/image/upload/v1789963004/moor_logo.png",
    isFeatured: true,
  },
  {
    id: "legacy-project-09",
    title: "Moor Harry Character Design",
    category: "Logo Design",
    shortDescription: "Unique character-based logo design bringing personality and charm to the brand.",
    detailedDescription: "A custom character logo design for Moor Harry, combining playful elements with professional execution. This design adds a friendly, approachable face to the brand while maintaining visual consistency across all touchpoints.",
    tags: ["Character Design", "Logo Design", "Illustration", "Brand Identity"],
    image: "https://res.cloudinary.com/dxjodwemx/image/upload/v1789963001/moor_harry.png",
  },
  {
    id: "legacy-project-10",
    title: "Moor Hall Branding Package",
    category: "Logo Design",
    shortDescription: "Comprehensive branding solution including logo, color scheme, and visual guidelines.",
    detailedDescription: "Complete branding package for Moor Hall, delivering a cohesive visual identity system. Includes primary and secondary logo variations, color palette, typography guidelines, and brand application examples for consistent brand representation.",
    tags: ["Branding", "Logo Design", "Visual Identity", "Brand Guidelines"],
    image: "https://res.cloudinary.com/dxjodwemx/image/upload/v1789962998/Moor_Hall_Branding.png",
    isFeatured: true,
  },
];

const isStoredImageKey = (image: string): boolean =>
  Boolean(image) &&
  !image.startsWith("/") &&
  !/^https?:\/\//i.test(image) &&
  !/^data:/i.test(image);

const main = async (): Promise<void> => {
  const uploadedKeys: string[] = [];

  try {
    const existing = await prisma.project.findMany({
      select: { id: true, title: true, image: true, imageKey: true },
    });
    const existingById = new Map(
      existing.map((project) => [project.id, project]),
    );
    const existingByTitle = new Map(
      existing.map((project) => [project.title.trim().toLowerCase(), project]),
    );
    const pending: Prisma.ProjectCreateInput[] = [];
    const updates: Prisma.ProjectUpdateArgs[] = [];

    for (const project of legacyProjects) {
      const existingProject =
        existingById.get(project.id) ||
        existingByTitle.get(project.title.trim().toLowerCase());
      if (existingProject) {
        const imageKey =
          existingProject.imageKey ||
          (isStoredImageKey(existingProject.image) ? existingProject.image : undefined);
        updates.push({
          where: { id: existingProject.id },
          data: {
            status: ProjectStatus.PUBLISHED,
            ...(imageKey && {
              image: await getProjectImageUrl(imageKey),
              imageKey,
            }),
            ...(project.isFeatured && { isFeatured: true }),
          },
        });
        console.log(`Preserving and publishing existing project: ${project.title}`);
        continue;
      }

      let image = project.image;
      let imageKey: string | undefined;
      if (project.imageAsset) {
        imageKey = `project-images/legacy/${project.id}.jpg`;
        const assetPath = path.join(__dirname, "legacy-project-images", project.imageAsset);
        const body = await readFile(assetPath);
        await uploadPrivateBuffer(body, imageKey, "image/jpeg");
        uploadedKeys.push(imageKey);
        image = await getProjectImageUrl(imageKey);
      }

      pending.push({
        id: project.id,
        title: project.title,
        category: project.category,
        shortDescription: project.shortDescription,
        detailedDescription: project.detailedDescription,
        tags: project.tags,
        image,
        ...(imageKey && { imageKey }),
        ...(project.siteURL && { siteURL: project.siteURL }),
        comingSoon: project.comingSoon ?? false,
        isFeatured: project.isFeatured ?? false,
        status: ProjectStatus.PUBLISHED,
      });
    }

    if (pending.length > 0 || updates.length > 0) {
      await prisma.$transaction(
        [
          ...updates.map((update) => prisma.project.update(update)),
          ...pending.map((project) => prisma.project.create({ data: project })),
        ],
      );
    }
    console.log(
      `Added ${pending.length} portfolio projects and published ${updates.length} existing matches.`,
    );
  } catch (error) {
    for (const key of uploadedKeys) {
      try {
        await deletePrivateFile(key);
      } catch (cleanupError) {
        console.error(`Could not clean up uploaded seed image ${key}:`, cleanupError);
      }
    }
    throw error;
  } finally {
    await prisma.$disconnect();
  }
};

main().catch((error: unknown) => {
  console.error("Failed to seed the existing portfolio projects:", error);
  process.exitCode = 1;
});
