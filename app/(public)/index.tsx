import { View, Text, TouchableOpacity, ScrollView, ImageBackground, useWindowDimensions, FlatList, Image, Linking, Animated } from 'react-native';
import { useGetActiveServices } from '@/tanstack/useServices';
import { useGetProjects } from '@/tanstack/useProjects';
import { useMemo, useRef, useState } from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';

export default function LandingPage() {
  const { width, height } = useWindowDimensions();
  const router = useRouter();
  
  // Fetch active services
  const servicesQuery = useGetActiveServices();
  const projectsQuery = useGetProjects();
  
  // Separate hook variables
  const servicesData = servicesQuery.data;
  const isLoadingServices = servicesQuery.isLoading;
  const servicesError = servicesQuery.error;
  const projectsData = projectsQuery.data;
  const isLoadingProjects = projectsQuery.isLoading;
  const projectsError = projectsQuery.error;
  
  // Extract services from response
  const services = useMemo(() => {
    return servicesData?.data?.services || servicesData?.services || servicesData?.data || [];
  }, [servicesData]);

  const projects = useMemo(() => {
    return projectsData?.data?.projects || projectsData?.projects || projectsData?.data || [];
  }, [projectsData]);

  console.log(projects)
  
  // Calculate responsive hero height based on screen size
  // Mobile: ~50% of screen height, Tablet: ~60%, Desktop: ~70%
  const getHeroHeight = () => {
    if (width < 640) {
      // Mobile
      return height * 0.6;
    } else if (width < 1024) {
      // Tablet
      return height * 0.6;
    } else {
      // Desktop
      return height * 0.7;
    }
  };

  const heroHeight = getHeroHeight();
  
  // Calculate grid columns based on screen width
  const getGridColumns = () => {
    if (width < 640) {
      return 1; // Mobile: 1 column
    } else if (width < 1024) {
      return 2; // Tablet: 2 columns
    } else {
      return 3; // Desktop: 3 columns
    }
  };

  const gridColumns = getGridColumns();
  
  // Service Skeleton Component
  const ServiceSkeleton = () => (
    <View className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <View className="items-center mb-3">
        <View className="w-16 h-16 rounded-full bg-gray-200" />
      </View>
      <View className="h-4 bg-gray-200 rounded mb-2" />
      <View className="h-3 bg-gray-200 rounded mb-1 w-3/4" />
      <View className="h-3 bg-gray-200 rounded w-2/3" />
    </View>
  );
  
  // Service Card Component
  const ServiceCard = ({ service }: { service: any }) => {
    const serviceIcon = service.icon || 'business-center';
    const serviceTitle = service.title || service.name || 'Service';
    const serviceDescription = service.description || '';
    
    return (
      <TouchableOpacity
        className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm active:opacity-80"
        onPress={() => console.log('Service clicked:', service)}
      >
        <View className="items-center mb-3">
          <View className="w-16 h-16 rounded-full bg-brand-primary/10 items-center justify-center">
            <MaterialIcons name={serviceIcon as any} size={32} color="#7b1c1c" />
          </View>
        </View>
        <Text className="font-poppins text-base font-semibold text-gray-900 mb-2 text-center" numberOfLines={2}>
          {serviceTitle}
        </Text>
        {serviceDescription ? (
          <Text className="font-inter text-sm text-gray-600 text-center" numberOfLines={3}>
            {serviceDescription}
          </Text>
        ) : null}
      </TouchableOpacity>
    );
  };

  const ProjectSkeleton = () => (
    <View className="rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm">
      <View className="w-full h-48 bg-gray-200" />
      <View className="p-4">
        <View className="h-4 bg-gray-200 rounded mb-3 w-3/4" />
        <View className="h-3 bg-gray-200 rounded mb-2" />
        <View className="h-3 bg-gray-200 rounded w-2/3" />
      </View>
    </View>
  );
  
  // Render item for FlatList
  const renderServiceItem = ({ item }: { item: any }) => {
    const itemWidth = gridColumns === 1 ? '100%' : gridColumns === 2 ? '48%' : '31%';
    return (
      <View style={{ width: itemWidth }}>
        <ServiceCard service={item} />
      </View>
    );
  };

  const ProjectCard = ({ project }: { project: any }) => {
    const projectImage = project.attachments?.[0]?.url;
    const projectTitle = project.title || 'Project';
    const projectDescription = project.description || '';
    const projectLink = project.link;
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const [hovered, setHovered] = useState(false);

    const handleHoverIn = () => {
      setHovered(true);
      Animated.spring(scaleAnim, { toValue: 1.05, useNativeDriver: true, speed: 20 }).start();
    };

    const handleHoverOut = () => {
      setHovered(false);
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, speed: 20 }).start();
    };

    return (
      <Animated.View
        // @ts-ignore — web-only props
        onMouseEnter={handleHoverIn}
        onMouseLeave={handleHoverOut}
        style={{ transform: [{ scale: scaleAnim }] }}
        className={`rounded-2xl overflow-hidden bg-background border ${
          hovered ? 'border-brand-primary shadow-lg shadow-brand-primary' : 'border-border shadow-sm'
        }`}
      >
        {projectImage ? (
          <Image
            source={{ uri: projectImage }}
            className="w-full h-48 bg-background-secondary"
            resizeMode="cover"
          />
        ) : (
          <View className="w-full h-48 bg-background-secondary items-center justify-center">
            <MaterialIcons name="image" size={48} color="#9ca3af" />
          </View>
        )}
        <View className="p-4">
          <Text className="font-poppins text-h3 font-semibold text-text mb-2" numberOfLines={2}>
            {projectTitle}
          </Text>
          {projectDescription ? (
            <Text className="font-inter text-small text-text-muted mb-3" numberOfLines={3}>
              {projectDescription}
            </Text>
          ) : null}
          {projectLink ? (
            <TouchableOpacity
              onPress={() => Linking.openURL(projectLink)}
              className="btn-primary self-start flex-row items-center gap-1.5 py-2 px-3"
              activeOpacity={0.8}
            >
              <MaterialIcons name="open-in-new" size={16} color="white" />
              <Text className="btn-text-primary text-sm">Visit Project</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </Animated.View>
    );
  };

  const renderProjectItem = ({ item }: { item: any }) => {
    const itemWidth = gridColumns === 1 ? '100%' : gridColumns === 2 ? '48%' : '31%';
    return (
      <View style={{ width: itemWidth }}>
        <ProjectCard project={item} />
      </View>
    );
  };
  
  // Key extractor for FlatList
  const keyExtractor = (item: any, index: number) => {
    return item._id || item.id || `service-${index}`;
  };

  const projectKeyExtractor = (item: any, index: number) => {
    return item._id || item.id || `project-${index}`;
  };

  return (
    <ScrollView className="flex-1 bg-white">

      {/* Hero Section with Background Image */}
      <ImageBackground
        source={require('@/assets/images/HeroBackground.jpeg')}
        resizeMode="cover"
        style={{
          width: '100%',
          height: heroHeight
        }}
        className="relative flex items-start justify-center"
      >
        {/* Dark overlay for better text readability */}
        <View 
          style={{ 
            position: 'absolute', 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0, 
            backgroundColor: 'rgba(0, 0, 0, 0.8)' 
          }}
        />
        
        {/* Hero Content */}
        <View className="p-5 ">
           
          {/* word content  */}
          <View className="max-w-lg xl:max-w-xl space-y-4">

            <Text className="text-brand-soft text-sm md:text-xl  font-semibold  md:font-bold">BUILT FOR FUTURE</Text>

            <Text className="text-white text-3xl sm:text-4xl md:text-5xl font-extrabold">
              Innovative Tech solutions for Tomorrow&apos;s Business
            </Text>

            <Text className="text-slate-200 text-xs md:text-base">
              Empowering your growth with cutting-edge softwear and AI automation.
              We architect digital sanctuaries that drive efficiency and scale
            </Text>
            
            {/* buttons */}
            <View className="max-w-sm md:flex md:flex-row md:gap-x-3 space-y-3">

              <TouchableOpacity className="bg-brand-primary rounded-xl py-2 px-3">
                <Text className="text-white">Get Started</Text>
              </TouchableOpacity>

              <TouchableOpacity className="border-2 border-slate-200 rounded-xl py-2 px-3">
                <Text className="text-slate-300">View Our Work</Text>
              </TouchableOpacity>

            </View>

          </View>

          {/* image */}
          <View className="">                                               
                                                                                                                        
          </View>   
          
        </View>

      </ImageBackground>

      {/* Services Section */}
      <View className="p-5">
        <Text className="text-2xl font-poppins font-semibold text-black mb-4 text-center">
          Our Services
        </Text>
        <Text className="text-base font-inter text-gray-700 mb-6 text-center">
          We offer a wide range of technology solutions tailored to your business needs.
        </Text>
        
        {/* Services Grid */}
        {isLoadingServices && (
          <FlatList
            key={`skeleton-${gridColumns}`}
            data={Array.from({ length: 6 })}
            numColumns={gridColumns}
            keyExtractor={(_, index) => `skeleton-${index}`}
            renderItem={() => {
              const itemWidth = gridColumns === 1 ? '100%' : gridColumns === 2 ? '48%' : '31%';
              return (
                <View style={{ width: itemWidth }}>
                  <ServiceSkeleton />
                </View>
              );
            }}
            scrollEnabled={false}
            columnWrapperStyle={gridColumns > 1 ? { justifyContent: 'space-between' } : undefined}
            contentContainerStyle={{ gap: 16 }}
          />
        )}
        
        {servicesError && (
          <View className="items-center justify-center py-8">
            <MaterialIcons name="error-outline" size={48} color="#9ca3af" />
            <Text className="font-inter text-base text-gray-600 mt-4 text-center">
              Unable to load services at this time.
            </Text>
          </View>
        )}
        
        {services.length === 0 && !isLoadingServices && !servicesError && (
          <View className="items-center justify-center py-8">
            <MaterialIcons name="business-center" size={48} color="#9ca3af" />
            <Text className="font-inter text-base text-gray-600 mt-4 text-center">
              No services available at this time.
            </Text>
          </View>
        )}
        
        {services.length > 0 && (
          <FlatList
            key={`services-${gridColumns}`}
            data={services}
            numColumns={gridColumns}
            keyExtractor={keyExtractor}
            renderItem={renderServiceItem}
            scrollEnabled={false}
            columnWrapperStyle={gridColumns > 1 ? { justifyContent: 'space-between' } : undefined}
            contentContainerStyle={{ gap: 16 }}
          />
        )}
      </View>

      {/* Our Work Section */}
      <View className="p-5 bg-gray-50">
        <Text className="text-2xl font-poppins font-semibold text-black mb-4 text-center">
          Our Work
        </Text>
        <Text className="text-base font-inter text-gray-700 mb-6 text-center">
          Explore some of the projects we have delivered for our clients.
        </Text>

        {isLoadingProjects && (
          <FlatList
            key={`project-skeleton-${gridColumns}`}
            data={Array.from({ length: 3 })}
            numColumns={gridColumns}
            keyExtractor={(_, index) => `project-skeleton-${index}`}
            renderItem={() => {
              const itemWidth = gridColumns === 1 ? '100%' : gridColumns === 2 ? '48%' : '31%';
              return (
                <View style={{ width: itemWidth }}>
                  <ProjectSkeleton />
                </View>
              );
            }}
            scrollEnabled={false}
            columnWrapperStyle={gridColumns > 1 ? { justifyContent: 'space-between' } : undefined}
            contentContainerStyle={{ gap: 16 }}
          />
        )}

        {projectsError && (
          <View className="items-center justify-center py-8">
            <MaterialIcons name="error-outline" size={48} color="#9ca3af" />
            <Text className="font-inter text-base text-gray-600 mt-4 text-center">
              Unable to load projects at this time.
            </Text>
          </View>
        )}

        {projects.length === 0 && !isLoadingProjects && !projectsError && (
          <View className="items-center justify-center py-8">
            <MaterialIcons name="work-outline" size={48} color="#9ca3af" />
            <Text className="font-inter text-base text-gray-600 mt-4 text-center">
              No projects available at this time.
            </Text>
          </View>
        )}

        {projects.length > 0 && (
          <>
            <FlatList
              key={`projects-${gridColumns}`}
              data={projects.slice(0, 6)}
              numColumns={gridColumns}
              keyExtractor={projectKeyExtractor}
              renderItem={renderProjectItem}
              scrollEnabled={false}
              columnWrapperStyle={gridColumns > 1 ? { justifyContent: 'space-between' } : undefined}
              contentContainerStyle={{ gap: 16 }}
            />
            {projects.length > 6 && (
              <TouchableOpacity
                onPress={() => router.push('/(authenticated)/projects')}
                className="mt-6 self-center btn-ghost border-2 border-brand-primary flex-row items-center gap-2 px-6 py-2.5"
                activeOpacity={0.8}
              >
                <Text className="font-poppins font-bold text-base text-brand-primary">View More</Text>
                <MaterialIcons name="arrow-forward" size={18} color="#7b1c1c" />
              </TouchableOpacity>
            )}
          </>
        )}
      </View>

      {/* mission */}
      <View></View>

      {/* Trusted by Industry */}
      <View></View>

      {/* CTA */}
      <View></View>

    </ScrollView>
  );
}
