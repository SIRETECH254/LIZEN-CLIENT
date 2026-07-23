import { View, Text, ScrollView, TouchableOpacity, FlatList, useWindowDimensions } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useGetActiveServices } from '@/tanstack/useServices';

const WHY_US = [
  {
    icon: 'groups' as const,
    title: 'Expert Team',
    description: 'Senior engineers across web, mobile, embedded, and AI — one team, all the capability you need.',
  },
  {
    icon: 'verified' as const,
    title: 'End-to-End Delivery',
    description: 'From discovery and design through to deployment and support — we own the full lifecycle.',
  },
  {
    icon: 'support-agent' as const,
    title: 'Ongoing Support',
    description: "We stay with you after launch, optimising and scaling your product as your business grows.",
  },
];

type Service = {
  _id?: string;
  id?: string;
  title?: string;
  name?: string;
  description?: string;
  icon?: string;
  isActive?: boolean;
};

export default function ServicesPage() {
  const { width } = useWindowDimensions();
  const router = useRouter();

  const { data: servicesData, isLoading, isError } = useGetActiveServices();

  const isMobile = width < 640;
  const isDesktop = width >= 1024;

  const numColumns = isMobile ? 1 : width < 1024 ? 2 : 3;
  const whyColumns = isMobile ? 1 : 3;

  const services: Service[] = useMemo(() => {
    return servicesData?.data?.services || servicesData?.services || servicesData?.data || [];
  }, [servicesData]);

  const cardWidth = numColumns === 1 ? '100%' : numColumns === 2 ? '48%' : '31%';

  const renderServiceCard = ({ item }: { item: Service }) => {
    const key = item._id || item.id || item.title || item.name || '';
    const title = item.title || item.name || '';
    const iconName = (item.icon || 'miscellaneous-services') as React.ComponentProps<typeof MaterialIcons>['name'];

    return (
      <View key={key} style={{ width: cardWidth }}>
        <View className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 flex-1">
          <View className="w-14 h-14 rounded-full bg-brand-tint items-center justify-center mb-4">
            <MaterialIcons name={iconName} size={28} color="#7b1c1c" />
          </View>
          <Text className="font-poppins text-base font-semibold text-gray-900 mb-2">
            {title}
          </Text>
          <Text className="font-inter text-sm text-gray-600 leading-5 mb-4" numberOfLines={3}>
            {item.description}
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/(public)/contact')}
            className="flex-row items-center gap-1"
            activeOpacity={0.7}
          >
            <Text className="font-inter text-sm font-semibold text-brand-primary">
              Learn More
            </Text>
            <MaterialIcons name="arrow-forward" size={14} color="#7b1c1c" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderWhyCard = ({ item }: { item: typeof WHY_US[0] }) => {
    const cardW = whyColumns === 1 ? '100%' : '31%';
    return (
      <View style={{ width: cardW }}>
        <View className="items-center px-4">
          <View className="w-14 h-14 rounded-full bg-white items-center justify-center mb-4 shadow-sm">
            <MaterialIcons name={item.icon} size={26} color="#7b1c1c" />
          </View>
          <Text className="font-poppins text-base font-semibold text-gray-900 text-center mb-2">
            {item.title}
          </Text>
          <Text className="font-inter text-sm text-gray-600 leading-5 text-center">
            {item.description}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <ScrollView className="flex-1 bg-white">

      {/* ─── 1. Hero Banner ─── */}
      <View className="bg-gray-900 px-6 py-16 items-start justify-center">
        <View style={{ maxWidth: isDesktop ? 640 : undefined }}>
          <Text className="text-brand-soft text-xs font-semibold uppercase tracking-widest mb-3">
            WHAT WE DO
          </Text>
          <Text className="text-white font-poppins font-extrabold text-3xl mb-4 leading-tight">
            Services Built for{'\n'}Your Business
          </Text>
          <Text className="text-slate-300 font-inter text-sm leading-6" style={{ maxWidth: 520 }}>
            From web and mobile applications to AI automation and embedded systems — Lizen delivers end-to-end technology solutions tailored to your goals.
          </Text>
        </View>
      </View>

      {/* ─── 2. Services Grid ─── */}
      <View className="bg-gray-50 px-6 py-14">
        <Text className="font-poppins font-bold text-2xl text-gray-900 text-center mb-2">
          Our Services
        </Text>
        <Text className="font-inter text-base text-gray-500 text-center mb-8">
          Everything you need to bring your technology vision to life.
        </Text>

        {isLoading && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between' }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <View
                key={i}
                style={{ width: cardWidth }}
                className="bg-gray-200 rounded-2xl h-48"
              />
            ))}
          </View>
        )}

        {isError && !isLoading && (
          <View className="items-center py-16">
            <MaterialIcons name="error-outline" size={48} color="#d1d5db" />
            <Text className="font-poppins text-base font-semibold text-gray-400 mt-4">
              Could not load services
            </Text>
            <Text className="font-inter text-sm text-gray-400 mt-1 text-center">
              Please check your connection and try again.
            </Text>
          </View>
        )}

        {!isLoading && !isError && services.length === 0 && (
          <View className="items-center py-16">
            <MaterialIcons name="inbox" size={48} color="#d1d5db" />
            <Text className="font-poppins text-base font-semibold text-gray-400 mt-4">
              No services available
            </Text>
          </View>
        )}

        {!isLoading && !isError && services.length > 0 && (
          <FlatList
            key={`services-${numColumns}`}
            data={services}
            numColumns={numColumns}
            keyExtractor={(item) => item._id || item.id || item.title || item.name || Math.random().toString()}
            renderItem={renderServiceCard}
            scrollEnabled={false}
            columnWrapperStyle={numColumns > 1 ? { justifyContent: 'space-between' } : undefined}
            contentContainerStyle={{ gap: 16 }}
          />
        )}
      </View>

      {/* ─── 3. Why Choose Us Strip ─── */}
      <View className="bg-brand-tint px-6 py-14">
        <Text className="font-poppins font-bold text-2xl text-gray-900 text-center mb-2">
          Why Work With Lizen?
        </Text>
        <Text className="font-inter text-base text-gray-600 text-center mb-10">
          We're not just a vendor — we're a technology partner invested in your success.
        </Text>
        <FlatList
          key={`why-${whyColumns}`}
          data={WHY_US}
          numColumns={whyColumns}
          keyExtractor={(item) => item.title}
          renderItem={renderWhyCard}
          scrollEnabled={false}
          columnWrapperStyle={whyColumns > 1 ? { justifyContent: 'space-between' } : undefined}
          contentContainerStyle={{ gap: 24 }}
        />
      </View>

      {/* ─── 4. CTA Section ─── */}
      <View className="bg-gray-900 px-6 py-16 items-center">
        <Text className="text-brand-soft text-xs font-semibold uppercase tracking-widest mb-4 text-center">
          LET'S GET STARTED
        </Text>
        <Text className="font-poppins font-extrabold text-2xl text-white text-center mb-4 leading-snug" style={{ maxWidth: 560 }}>
          Ready to Build Something Great?
        </Text>
        <Text className="font-inter text-base text-slate-300 text-center mb-8 leading-6" style={{ maxWidth: 440 }}>
          Tell us what you need — we'll scope it, price it, and deliver it. No fluff, just results.
        </Text>

        <View style={isMobile
          ? { flexDirection: 'column', width: '100%', maxWidth: 320, gap: 12 }
          : { flexDirection: 'row', gap: 16, alignItems: 'center' }
        }>
          <TouchableOpacity
            onPress={() => router.push('/(public)/contact')}
            className="bg-brand-primary rounded-xl py-3 px-6 flex-row items-center justify-center gap-2"
            activeOpacity={0.85}
          >
            <Text className="text-white font-poppins font-semibold text-base">
              Get a Quote
            </Text>
            <MaterialIcons name="arrow-forward" size={18} color="white" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/(public)/about')}
            className="border-2 border-slate-400 rounded-xl py-3 px-6 flex-row items-center justify-center gap-2"
            activeOpacity={0.85}
          >
            <Text className="text-slate-200 font-poppins font-semibold text-base">
              Learn About Us
            </Text>
          </TouchableOpacity>
        </View>

        <Text className="font-inter text-sm text-slate-500 mt-6 text-center">
          No commitment. Just a conversation.
        </Text>
      </View>

    </ScrollView>
  );
}
