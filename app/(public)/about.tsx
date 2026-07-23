import { View, Text, ScrollView, TouchableOpacity, FlatList, useWindowDimensions } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';

const CORE_VALUES = [
  {
    icon: 'lightbulb' as const,
    title: 'Innovation',
    description: 'We embrace emerging technologies and creative thinking to deliver solutions that keep you ahead of the curve.',
  },
  {
    icon: 'verified' as const,
    title: 'Reliability',
    description: 'We deliver on our commitments — on time, within scope, and built to last in production environments.',
  },
  {
    icon: 'visibility' as const,
    title: 'Transparency',
    description: 'No surprises. You get full visibility into progress, costs, and decisions at every stage of the project.',
  },
  {
    icon: 'workspace-premium' as const,
    title: 'Excellence',
    description: 'Good enough is never our standard. We craft every detail with the precision your business deserves.',
  },
];

const SERVICES = [
  { icon: 'language' as const, label: 'Website Development' },
  { icon: 'phone-iphone' as const, label: 'Mobile & Desktop Apps' },
  { icon: 'memory' as const, label: 'Embedded Systems' },
  { icon: 'psychology' as const, label: 'Tech Consultancy' },
  { icon: 'auto-awesome' as const, label: 'AI Automation' },
];

const STATS = [
  { value: '50+', label: 'Projects Delivered' },
  { value: '30+', label: 'Happy Clients' },
  { value: '5+', label: 'Years Experience' },
  { value: '100%', label: 'Client Focus' },
];

const STEPS = [
  {
    number: '01',
    title: 'Discover',
    icon: 'search' as const,
    description: 'We start by listening — understanding your goals, constraints, and the problem you need solved before a single line of code is written.',
  },
  {
    number: '02',
    title: 'Design & Build',
    icon: 'construction' as const,
    description: 'Our team architects and builds your solution with precision — iterating with your feedback until it feels exactly right.',
  },
  {
    number: '03',
    title: 'Support & Scale',
    icon: 'trending-up' as const,
    description: "We don't disappear after launch. We maintain, optimise, and scale your product as your business grows.",
  },
];

export default function AboutPage() {
  const { width } = useWindowDimensions();
  const router = useRouter();

  const isMobile = width < 640;
  const isDesktop = width >= 1024;

  const valuesColumns = isMobile ? 1 : width < 1024 ? 2 : 4;
  const stepsColumns = isMobile ? 1 : 3;

  const renderValueCard = ({ item }: { item: typeof CORE_VALUES[0] }) => {
    const cardWidth = valuesColumns === 1 ? '100%' : valuesColumns === 2 ? '48%' : '23%';
    return (
      <View style={{ width: cardWidth }}>
        <View className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
          <View className="w-14 h-14 rounded-full bg-brand-tint items-center justify-center mb-4">
            <MaterialIcons name={item.icon} size={28} color="#7b1c1c" />
          </View>
          <Text className="font-poppins text-base font-semibold text-gray-900 mb-2">
            {item.title}
          </Text>
          <Text className="font-inter text-sm text-gray-600 leading-5">
            {item.description}
          </Text>
        </View>
      </View>
    );
  };

  const renderStepCard = ({ item }: { item: typeof STEPS[0] }) => {
    const cardWidth = stepsColumns === 1 ? '100%' : '31%';
    return (
      <View style={{ width: cardWidth }}>
        <View className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <View className="flex-row items-center mb-4 gap-3">
            <View className="w-10 h-10 rounded-full bg-brand-primary items-center justify-center">
              <Text className="font-poppins font-bold text-white text-sm">{item.number}</Text>
            </View>
            <MaterialIcons name={item.icon} size={22} color="#7b1c1c" />
          </View>
          <Text className="font-poppins text-base font-semibold text-gray-900 mb-2">
            {item.title}
          </Text>
          <Text className="font-inter text-sm text-gray-600 leading-5">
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
            WHO WE ARE
          </Text>
          <Text className="text-white font-poppins font-extrabold text-3xl md:text-5xl mb-4 leading-tight">
            We Build the Technology{'\n'}Your Business Deserves
          </Text>
          <Text className="text-slate-300 font-inter text-sm md:text-base leading-6" style={{ maxWidth: 520 }}>
            Lizen is a tech company on a mission to close the gap between ambitious ideas and working products — delivering software, apps, and AI solutions that create real competitive advantage.
          </Text>
        </View>
      </View>

      {/* ─── 2. Mission Statement ─── */}
      <View className="bg-white px-6 py-14">
        <View style={isDesktop ? { flexDirection: 'row', gap: 48, alignItems: 'flex-start', maxWidth: 960, alignSelf: 'center' } : {}}>

          {/* Pull Quote */}
          <View style={isDesktop ? { flex: 1 } : { marginBottom: 24 }} className="border-l-4 border-brand-primary pl-5">
            <Text className="font-poppins font-bold text-2xl md:text-3xl text-gray-900 leading-snug">
              "Technology should solve problems, not create them."
            </Text>
          </View>

          {/* Body */}
          <View style={isDesktop ? { flex: 1 } : {}}>
            <Text className="font-inter text-base text-gray-700 leading-7 mb-4">
              We founded Lizen with a single conviction: that great software is defined not by its complexity, but by how effortlessly it solves the problem it was built for.
            </Text>
            <Text className="font-inter text-base text-gray-700 leading-7 mb-4">
              From startups finding their footing to established businesses modernising their operations, we partner closely with every client to understand the problem before we write the first line of code.
            </Text>
            <Text className="font-inter text-base text-gray-700 leading-7">
              The result is software that works exactly as it should — and a client who always knows what they're getting.
            </Text>
          </View>

        </View>
      </View>

      {/* ─── 3. Core Values ─── */}
      <View className="bg-gray-50 px-6 py-14">
        <Text className="font-poppins font-bold text-2xl md:text-3xl text-gray-900 text-center mb-2">
          What We Stand For
        </Text>
        <Text className="font-inter text-base text-gray-500 text-center mb-8">
          Four principles that guide every project and every conversation.
        </Text>
        <FlatList
          key={`values-${valuesColumns}`}
          data={CORE_VALUES}
          numColumns={valuesColumns}
          keyExtractor={(item) => item.title}
          renderItem={renderValueCard}
          scrollEnabled={false}
          columnWrapperStyle={valuesColumns > 1 ? { justifyContent: 'space-between' } : undefined}
          contentContainerStyle={{ gap: 16 }}
        />
      </View>

      {/* ─── 4. What We Do ─── */}
      <View className="bg-white px-6 py-14">
        <Text className="font-poppins font-bold text-2xl md:text-3xl text-gray-900 text-center mb-2">
          What We Do
        </Text>
        <Text className="font-inter text-base text-gray-500 text-center mb-8">
          End-to-end technology services under one roof.
        </Text>

        <View className="flex-row flex-wrap justify-center gap-3 mb-8">
          {SERVICES.map((service) => (
            <View
              key={service.label}
              className="flex-row items-center gap-2 bg-brand-tint rounded-full px-4 py-2"
            >
              <MaterialIcons name={service.icon} size={18} color="#7b1c1c" />
              <Text className="font-inter text-sm font-semibold text-brand-primary">
                {service.label}
              </Text>
            </View>
          ))}
        </View>

        <Text className="font-inter text-base text-gray-700 leading-7 text-center" style={{ maxWidth: 680, alignSelf: 'center' }}>
          Whether you need a customer-facing web app, a native mobile product, an AI workflow that saves your team hours each week, or an embedded system built for the field — we have the capability and the experience to deliver it. We are your single point of accountability for technology.
        </Text>
      </View>

      {/* ─── 5. Stats Strip ─── */}
      <View className="bg-brand-primary px-6 py-12">
        <View style={isDesktop ? { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' } : { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 32 }}>
          {STATS.map((stat) => (
            <View key={stat.label} style={isMobile ? { width: '45%' } : {}} className="items-center">
              <Text className="font-poppins font-extrabold text-4xl md:text-5xl text-white mb-1">
                {stat.value}
              </Text>
              <Text className="font-inter text-sm text-red-200 text-center">
                {stat.label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* ─── 6. How We Work ─── */}
      <View className="bg-white px-6 py-14">
        <Text className="font-poppins font-bold text-2xl md:text-3xl text-gray-900 text-center mb-2">
          How We Work
        </Text>
        <Text className="font-inter text-base text-gray-500 text-center mb-8">
          A proven process that keeps you in control from day one to delivery.
        </Text>
        <FlatList
          key={`steps-${stepsColumns}`}
          data={STEPS}
          numColumns={stepsColumns}
          keyExtractor={(item) => item.title}
          renderItem={renderStepCard}
          scrollEnabled={false}
          columnWrapperStyle={stepsColumns > 1 ? { justifyContent: 'space-between' } : undefined}
          contentContainerStyle={{ gap: 16 }}
        />
      </View>

      {/* ─── 7. CTA Section ─── */}
      <View className="bg-gray-900 px-6 py-16 items-center">
        <Text className="text-brand-soft text-xs font-semibold uppercase tracking-widest mb-4 text-center">
          READY TO BUILD SOMETHING GREAT?
        </Text>
        <Text className="font-poppins font-extrabold text-2xl md:text-4xl text-white text-center mb-4 leading-snug" style={{ maxWidth: 640 }}>
          Turn Your Vision Into a Product That Works
        </Text>
        <Text className="font-inter text-base text-slate-300 text-center mb-8 leading-6" style={{ maxWidth: 480 }}>
          Tell us what you need — we'll design, build, and deliver a tailored solution that solves your real business problems. No cookie-cutter templates. Just technology that fits.
        </Text>

        <View style={isMobile ? { flexDirection: 'column', width: '100%', maxWidth: 320, gap: 12 } : { flexDirection: 'row', gap: 16, alignItems: 'center' }}>
          <TouchableOpacity
            onPress={() => router.push('/(public)/contact')}
            className="bg-brand-primary rounded-xl py-3 px-6 flex-row items-center justify-center gap-2"
            activeOpacity={0.85}
          >
            <Text className="text-white font-poppins font-semibold text-base">
              Start a Project
            </Text>
            <MaterialIcons name="arrow-forward" size={18} color="white" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/(public)/services')}
            className="border-2 border-slate-400 rounded-xl py-3 px-6 flex-row items-center justify-center gap-2"
            activeOpacity={0.85}
          >
            <Text className="text-slate-200 font-poppins font-semibold text-base">
              Explore Our Services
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
