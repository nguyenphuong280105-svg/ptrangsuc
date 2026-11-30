export declare enum FengShuiElement {
    METAL = "METAL",// Kim (Trắng, xám, ánh kim)
    WOOD = "WOOD",// Mộc (Xanh lục, xanh lá)
    WATER = "WATER",// Thủy (Đen, xanh dương thẫm)
    FIRE = "FIRE",// Hỏa (Đỏ, hồng, tím)
    EARTH = "EARTH"
}
export declare enum UserRole {
    CUSTOMER = "CUSTOMER",
    STAFF = "STAFF",
    ADMIN = "ADMIN",
    SUPER_ADMIN = "SUPER_ADMIN"
}
export declare enum ProductStatus {
    DRAFT = "DRAFT",
    ACTIVE = "ACTIVE",
    ARCHIVED = "ARCHIVED"
}
export declare enum OrderStatus {
    PENDING = "PENDING",
    CONFIRMED = "CONFIRMED",
    PROCESSING = "PROCESSING",
    SHIPPING = "SHIPPING",
    DELIVERED = "DELIVERED",
    COMPLETED = "COMPLETED",
    CANCELLED = "CANCELLED",
    RETURN_REQUESTED = "RETURN_REQUESTED",
    REFUNDED = "REFUNDED"
}
export declare enum PaymentStatus {
    UNPAID = "UNPAID",
    PENDING = "PENDING",
    PAID = "PAID",
    FAILED = "FAILED",
    REFUNDED = "REFUNDED"
}
export declare enum PaymentProvider {
    COD = "COD",
    VNPAY = "VNPAY",
    MOMO = "MOMO",
    BANK_TRANSFER = "BANK_TRANSFER"
}
export interface GemstoneProperty {
    element: FengShuiElement;
    chakra?: string;
    meaning: string;
    healingAttributes?: string[];
    hexColor: string;
    texturePattern?: 'smooth' | 'rutilated' | 'banded' | 'strawberry' | 'matte';
}
export interface GemstoneItem {
    id: string;
    name: string;
    slug: string;
    color: string;
    hexColor: string;
    origin: string;
    hardness: number;
    element: FengShuiElement;
    meaning: string;
    description: string;
    pricePerBead: number;
    availableSizesMm: number[];
    inStock: boolean;
    texturePattern?: string;
}
export interface CharmItem {
    id: string;
    name: string;
    slug: string;
    metal: 'silver925' | 'gold14k' | 'gold18k' | 'sandalwood';
    price: number;
    symbolMeaning: string;
    inStock: boolean;
}
export interface CustomBraceletDesign {
    version: number;
    bracelet: {
        wristSizeMm: number;
        beadSizeMm: number;
        totalBeadsCount: number;
        layout: 'circular' | 'pattern';
    };
    items: {
        type: 'gemstone' | 'charm';
        componentId: string;
        position: number;
        quantity: number;
        name?: string;
        color?: string;
    }[];
    settings: {
        stringType: 'elastic_cord' | 'braided_wire';
        charmColor?: 'gold' | 'silver' | 'rose_gold';
        engravingText?: string;
    };
    estimatedPrice: number;
}
export interface FengShuiRecommendationRequest {
    birthYear?: number;
    element?: FengShuiElement;
    intentGoal?: 'WEALTH' | 'CAREER' | 'LOVE_PEACE' | 'HEALTH_CALM' | 'PROTECTION';
    preferredColors?: string[];
    budget?: {
        min: number;
        max: number;
    };
    wristSizeMm?: number;
}
export interface FengShuiRecommendationResult {
    recommendedElement: FengShuiElement;
    elementAnalysis: {
        primaryElement: FengShuiElement;
        supportingElement: FengShuiElement;
        description: string;
        avoidElement?: FengShuiElement;
    };
    gemstones: GemstoneItem[];
    readyMadeProducts: {
        productId: string;
        name: string;
        slug: string;
        price: number;
        element: FengShuiElement;
        reason: string;
        matchScore: number;
        imageUrl?: string;
    }[];
    customDesignSuggestion?: CustomBraceletDesign;
    disclaimer: string;
}
export interface ApiResponse<T = any> {
    success: boolean;
    data: T;
    meta?: {
        page?: number;
        limit?: number;
        total?: number;
        totalPages?: number;
    } | null;
    error?: {
        code: string;
        message: string;
        details?: any[];
    };
}
