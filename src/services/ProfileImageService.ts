
import { axiosService } from "../Axios/axiosService";
import API from "./APIEndpoint";

interface CachedImage {
  url: string;
  timestamp: number;
}

const imageCache = new Map<string, CachedImage>();
const pendingRequests = new Map<string, Promise<string>>();

const groupImageCache = new Map<string, CachedImage>();
const pendingGroupRequests = new Map<string, Promise<string>>();

const CACHE_DURATION = 60 * 1000;

type ProfileImageListener = (userId: string, url: string) => void;
type GroupImageListener = (fileName: string, url: string) => void;

const listeners = new Set<ProfileImageListener>();
const groupListeners = new Set<GroupImageListener>();

const notifyListeners = (userId: string, url: string) => {
  listeners.forEach((listener) => listener(userId, url));
};

const notifyGroupListeners = (fileName: string, url: string) => {
  groupListeners.forEach((listener) => listener(fileName, url));
};

export const ProfileImage = {
  // PERSONAL PROFILE IMAGE

  subscribe(listener: ProfileImageListener) {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  },

  async getProfileImage(
    userId: string | number,
    forceRefresh = false
  ): Promise<string> {
    const id = String(userId);

    const cached = imageCache.get(id);

    if (
      !forceRefresh &&
      cached &&
      Date.now() - cached.timestamp < CACHE_DURATION
    ) {
      return cached.url;
    }

    if (!forceRefresh) {
      const pending = pendingRequests.get(id);
      if (pending) return pending;
    }

    if (forceRefresh) {
      const oldImage = imageCache.get(id);

      if (oldImage) URL.revokeObjectURL(oldImage.url);

      imageCache.delete(id);
    }

    const request = (async () => {
      try {
        const { data } = await axiosService.post(
          API.Get_Profile_image(id),
          null,
          { responseType: "blob" }
        );

        if (!data || data.size === 0) {
          throw new Error("Profile image is empty");
        }

        const imageUrl = URL.createObjectURL(data);

        const previous = imageCache.get(id);

        if (previous) URL.revokeObjectURL(previous.url);

        imageCache.set(id, {
          url: imageUrl,
          timestamp: Date.now(),
        });

        notifyListeners(id, imageUrl);

        return imageUrl;
      } finally {
        pendingRequests.delete(id);
      }
    })();

    pendingRequests.set(id, request);

    return request;
  },

  async refreshProfileImage(userId: string | number) {
    return this.getProfileImage(userId, true);
  },

  clearProfileImage(userId: string | number) {
    const id = String(userId);
    const oldImage = imageCache.get(id);

    if (oldImage) {
      URL.revokeObjectURL(oldImage.url);
      imageCache.delete(id);
    }

    pendingRequests.delete(id);
  },

  // GROUP PROFILE IMAGE

  subscribeGroup(listener: GroupImageListener) {
    groupListeners.add(listener);

    return () => {
      groupListeners.delete(listener);
    };
  },

async getGroupProfileImage(
  fileName: string,
  forceRefresh = false
): Promise<string> {
  const name = fileName.trim();

  if (!name) {
    throw new Error("Group image filename is required");
  }

  const cached = groupImageCache.get(name);

  if (
    !forceRefresh &&
    cached &&
    Date.now() - cached.timestamp < CACHE_DURATION
  ) {
    console.log("Group image cache hit:", name);
    return cached.url;
  }

  if (!forceRefresh) {
    const pending = pendingGroupRequests.get(name);
    if (pending) return pending;
  }

  const request = (async () => {
    try {
      console.log("Requesting group image:", name);

      const { data } = await axiosService.get(
        API.Get_Group_Profile_image(name),
        { responseType: "blob" }
      );

      if (!data || data.size === 0) {
        throw new Error("Group image response is empty");
      }

      console.log("Group image response:", {
        name,
        size: data.size,
        type: data.type,
      });

      if (!data.type.startsWith("image/")) {
        throw new Error(
          `Invalid group image content type: ${data.type}`
        );
      }

      const imageUrl = URL.createObjectURL(data);

      const previous = groupImageCache.get(name);

      groupImageCache.set(name, {
        url: imageUrl,
        timestamp: Date.now(),
      });

      if (previous && previous.url !== imageUrl) {
        URL.revokeObjectURL(previous.url);
      }

      notifyGroupListeners(name, imageUrl);

      console.log("Group image Blob URL created:", imageUrl);

      return imageUrl;
    } finally {
      pendingGroupRequests.delete(name);
    }
  })();

  pendingGroupRequests.set(name, request);

  return request;
},

  async refreshGroupProfileImage(fileName: string) {
    return this.getGroupProfileImage(fileName, true);
  },

  clearGroupProfileImage(fileName: string) {
    const name = String(fileName);
    const oldImage = groupImageCache.get(name);

    if (oldImage) {
      URL.revokeObjectURL(oldImage.url);
      groupImageCache.delete(name);
    }

    pendingGroupRequests.delete(name);
  },

  // CLEAR ALL CACHED IMAGES

  clearAll() {
    imageCache.forEach((image) => URL.revokeObjectURL(image.url));
    groupImageCache.forEach((image) => URL.revokeObjectURL(image.url));

    imageCache.clear();
    groupImageCache.clear();

    pendingRequests.clear();
    pendingGroupRequests.clear();
  },
};
