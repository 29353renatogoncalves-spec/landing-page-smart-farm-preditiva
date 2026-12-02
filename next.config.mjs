// Configuração do Next.js.

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    // Permite publicar o site mesmo que existam avisos de tipos TypeScript.
    ignoreBuildErrors: true,
  },
  images: {
    // As imagens são servidas tal como estão em /public, sem otimização automática.
    unoptimized: true,
  },
}

export default nextConfig
