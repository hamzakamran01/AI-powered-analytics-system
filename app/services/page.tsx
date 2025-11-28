'use client'

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Clock, Users, MapPin, TrendingUp, Search, Filter } from 'lucide-react'
import { servicesAPI } from '@/lib/api'
import { toast } from 'sonner'

interface Service {
  id: string
  name: string
  description: string
  isActive: boolean
  geofenceRadius: number
  address: string
  averageWaitTime: number
  estimatedWaitTime: number
  _count: {
    tokens: number
  }
}

export default function ServicesPage() {
  const router = useRouter()
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchServices()
  }, [])

  const fetchServices = async () => {
    try {
      setLoading(true)
      const response = await servicesAPI.getAll()
      setServices(response.data)
    } catch (error: any) {
      if (error.code === 'ECONNABORTED') {
        toast.error('Request timed out. Please check your connection.')
      } else if (error.response?.status === 500) {
        toast.error('Server error. Please try again later.')
      } else if (!error.response) {
        toast.error('Cannot connect to server. Is the backend running?')
      } else {
        toast.error('Failed to load services. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const filteredServices = services.filter(service =>
    service.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    service.description?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center gradient-aurora">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading services...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
      {/* Header */}
      <div className="gradient-primary py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <h1 className="text-5xl md:text-6xl font-bold text-white mb-4">
              Available Services
            </h1>
            <p className="text-blue-100 text-lg md:text-xl max-w-2xl mx-auto">
              Select a service to join the digital queue and skip the physical line
            </p>
          </motion.div>

          {/* Search Bar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-8 max-w-2xl mx-auto"
          >
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search for services..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white/10 glass border-white/20 text-white placeholder-blue-200 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all"
              />
            </div>
          </motion.div>
        </div>
      </div>

      {/* Services Grid */}
      <div className="max-w-7xl mx-auto px-4 py-16">
        {filteredServices.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20"
          >
            <div className="text-gray-400 mb-4">
              <Search className="w-16 h-16 mx-auto" />
            </div>
            <h3 className="text-2xl font-bold text-gray-700 mb-2">
              No services found
            </h3>
            <p className="text-gray-500">
              Try adjusting your search or check back later
            </p>
          </motion.div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredServices.map((service, index) => (
              <motion.div
                key={service.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -8, transition: { duration: 0.2 } }}
                onClick={() => service.isActive && router.push(`/services/${service.id}`)}
                className={`bg-white rounded-3xl shadow-xl transition-all duration-300 overflow-hidden group relative ${service.isActive
                    ? 'hover:shadow-2xl cursor-pointer hover:-translate-y-2'
                    : 'cursor-not-allowed'
                  }`}
              >
                {/* Inactive Overlay - just a subtle tint, no blur */}
                {!service.isActive && (
                  <div className="absolute inset-0 z-20 bg-white/40 pointer-events-none" />
                )}
                {/* Card Header with Gradient */}
                <div className="gradient-ocean h-32 relative overflow-hidden">
                  <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-all"></div>
                  <div className="absolute bottom-4 left-6">
                    <h3 className="text-2xl font-bold text-white mb-1">
                      {service.name}
                    </h3>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-6">
                  {/* Description */}
                  <p className="text-gray-600 mb-6 line-clamp-2">
                    {service.description || 'Digital queue service'}
                  </p>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-blue-50 rounded-xl p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Users className="w-4 h-4 text-blue-600" />
                        <span className="text-xs text-gray-600">In Queue</span>
                      </div>
                      <p className="text-2xl font-bold text-blue-600">
                        {service._count.tokens}
                      </p>
                    </div>

                    <div className="bg-purple-50 rounded-xl p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Clock className="w-4 h-4 text-purple-600" />
                        <span className="text-xs text-gray-600">Est. Wait</span>
                      </div>
                      <p className="text-2xl font-bold text-purple-600">
                        {Math.round(service.estimatedWaitTime || 0)}m
                      </p>
                    </div>
                  </div>

                  {/* Location */}
                  {service.address && (
                    <div className="flex items-start gap-2 mb-4 text-sm text-gray-500">
                      <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span className="line-clamp-2">{service.address}</span>
                    </div>
                  )}

                  {/* CTA Button */}
                  <button
                    disabled={!service.isActive}
                    className={`w-full py-3 rounded-xl font-semibold transition-all shadow-lg transform ${service.isActive
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700 hover:shadow-xl group-hover:scale-105'
                      : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                      }`}
                  >
                    {service.isActive ? 'Join Queue →' : 'Currently Unavailable'}
                  </button>
                </div>

                {/* Active/Inactive Indicator */}
                {service.isActive ? (
                  <div className="absolute top-4 right-4 bg-green-500 text-white px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 shadow-lg">
                    <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
                    Active
                  </div>
                ) : (
                  <div className="absolute top-4 right-4 bg-gray-500 text-white px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 shadow-lg">
                    <span className="w-2 h-2 bg-white rounded-full"></span>
                    Inactive
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom CTA */}
      <div className="max-w-4xl mx-auto px-4 pb-20">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-3xl p-8 md:p-12 text-center shadow-2xl"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Can't Find Your Service?
          </h2>
          <p className="text-blue-100 text-lg mb-6">
            Contact your organization to register their services on our platform
          </p>
          <button
            onClick={() => router.push('/')}
            className="px-8 py-4 bg-white text-blue-600 rounded-xl font-semibold hover:bg-blue-50 transition-all shadow-lg"
          >
            Go Back Home
          </button>
        </motion.div>
      </div>
    </div>
  )
}
