import React, { useEffect, useRef } from 'react'
import lottie from 'lottie-web'
import checkmarkData from '../assets/checkmark.json'

interface CheckmarkLottieProps {
  size?: number
  loop?: boolean
  className?: string
}

/**
 * The source `.lottie` canvas is 1200×886 with a 200px-diameter checkmark circle
 * surrounded by generous padding for burst stars. Scaling inner SVG by 4.2x
 * makes the checkmark fill ~70% of `size` while keeping the radiating stars intact.
 */
export const CheckmarkLottie: React.FC<CheckmarkLottieProps> = ({
  size = 64,
  loop = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const anim = lottie.loadAnimation({
      container: el,
      renderer: 'svg',
      loop,
      autoplay: true,
      animationData: checkmarkData,
      rendererSettings: {
        preserveAspectRatio: 'xMidYMid meet',
      },
    })

    return () => {
      anim.destroy()
    }
  }, [loop])

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative shrink-0 pointer-events-none flex items-center justify-center overflow-visible ${className}`}
      aria-hidden="true"
    >
      <div
        ref={containerRef}
        style={{
          width: size,
          height: size,
          transform: 'scale(3.6)',
          transformOrigin: 'center center',
        }}
      />
    </div>
  )
}
