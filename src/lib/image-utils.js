export function compressAvatarImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith("image/")) {
      reject(new Error("Vui lòng chọn một tệp hình ảnh."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được ảnh."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("Ảnh không hợp lệ."));
      image.onload = () => {
        const side = Math.min(image.naturalWidth, image.naturalHeight);
        const sourceX = (image.naturalWidth - side) / 2;
        const sourceY = (image.naturalHeight - side) / 2;
        const canvas = document.createElement("canvas");
        canvas.width = 256;
        canvas.height = 256;
        const context = canvas.getContext("2d");
        context.fillStyle = "#141210";
        context.fillRect(0, 0, 256, 256);
        context.drawImage(image, sourceX, sourceY, side, side, 0, 0, 256, 256);

        const webp = canvas.toDataURL("image/webp", 0.8);
        resolve(webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.8));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function compressCoverImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith("image/")) {
      reject(new Error("Vui lòng chọn một tệp hình ảnh."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được ảnh bìa."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("Ảnh bìa không hợp lệ."));
      image.onload = () => {
        const compress = (quality, maxWidth) => {
          const width = Math.min(image.naturalWidth, maxWidth);
          const height = Math.round(image.naturalHeight * (width / image.naturalWidth));
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const context = canvas.getContext("2d");
          context.drawImage(image, 0, 0, width, height);
          return canvas.toDataURL("image/jpeg", quality);
        };

        let width = Math.min(image.naturalWidth, 1200);
        let quality = 0.74;
        let result = compress(quality, width);
        const estimatedSize = (dataUrl) => dataUrl.length * 0.75;

        while (estimatedSize(result) > 200 * 1024 && quality > 0.5) {
          quality -= 0.08;
          result = compress(quality, width);
        }
        while (estimatedSize(result) > 200 * 1024 && width > 500) {
          width = Math.round(width * 0.82);
          result = compress(quality, width);
        }

        resolve(result);
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
