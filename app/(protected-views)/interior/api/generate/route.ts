import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

// Mock images for different styles
const STYLE_MOCK_IMAGES: Record<string, string[]> = {
  "modern-minimalist": [
    "https://images.unsplash.com/photo-1565538810643-b5bdb714032a?w=800&h=800&fit=crop",
    "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=800&h=800&fit=crop",
    "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&h=800&fit=crop",
    "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=800&fit=crop",
  ],
  "cozy-scandinavian": [
    "https://images.unsplash.com/photo-1600585152220-90363fe7e115?w=800&h=800&fit=crop",
    "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=800&h=800&fit=crop",
    "https://images.unsplash.com/photo-1600585152915-d208bec867a1?w=800&h=800&fit=crop",
    "https://images.unsplash.com/photo-1600585154363-67eb9e2e2099?w=800&h=800&fit=crop",
  ],
  "industrial-chic": [
    "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800&h=800&fit=crop",
    "https://images.unsplash.com/photo-1600607687644-c7171b42498b?w=800&h=800&fit=crop",
    "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=800&h=800&fit=crop",
    "https://images.unsplash.com/photo-1600607688969-a5bfcd646154?w=800&h=800&fit=crop",
  ],
  "default": [
    "https://images.unsplash.com/photo-1616137466211-f939a420be84?w=800&h=800&fit=crop",
    "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&h=800&fit=crop",
    "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=800&h=800&fit=crop",
    "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=800&h=800&fit=crop",
  ]
};

export async function POST(request: NextRequest) {
  try {
    // Check authentication using cookies
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken");
    
    if (!accessToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const image = formData.get("image") as File;
    const style = formData.get("style") as string;

    if (!image || !style) {
      return NextResponse.json(
        { error: "Image and style are required" },
        { status: 400 }
      );
    }

    // Validate file size (max 10MB)
    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
    if (image.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Image size must be less than 10MB" },
        { status: 400 }
      );
    }

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(image.type)) {
      return NextResponse.json(
        { error: "Only JPEG, PNG, and WebP images are supported" },
        { status: 400 }
      );
    }

    // Convert image to data URL for response
    const imageBuffer = await image.arrayBuffer();
    const base64Image = Buffer.from(imageBuffer).toString('base64');
    const imageDataUrl = `data:${image.type};base64,${base64Image}`;

    // Get mock images for the selected style
    const mockImages = STYLE_MOCK_IMAGES[style] || STYLE_MOCK_IMAGES["default"];
    
    // Simulate processing delay
    await new Promise((resolve) => setTimeout(resolve, 2000));

    return NextResponse.json({
      success: true,
      images: mockImages,
      style: style,
      generatedAt: new Date().toISOString(),
      originalImage: imageDataUrl
    });

  } catch (error) {
    console.error("Generation error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate designs" },
      { status: 500 }
    );
  }
}