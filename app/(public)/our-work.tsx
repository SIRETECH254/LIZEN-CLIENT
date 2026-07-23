import { View, Text, ScrollView, FlatList, TouchableOpacity, useWindowDimensions } from 'react-native';
import { useGetProjects } from '@/tanstack/useProjects';
import { useMemo } from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { ProjectCard, ProjectSkeleton } from '@/components/ui/ProjectCard';

export default function OurWorkPage() {
  const { width } = useWindowDimensions();
  const router = useRouter();

  const { data: projectsData, isLoading, error } = useGetProjects();

  const projects = useMemo(() => {
    return projectsData?.data?.projects || projectsData?.projects || projectsData?.data || [];
  }, [projectsData]);

  const gridColumns = width < 640 ? 1 : width < 1024 ? 2 : 3;

  const renderItem = ({ item }: { item: any }) => {
    const itemWidth = gridColumns === 1 ? '100%' : gridColumns === 2 ? '48%' : '31%';
    return (
      <View style={{ width: itemWidth }}>
        <ProjectCard project={item} />
      </View>
    );
  };

  const keyExtractor = (item: any, index: number) =>
    item._id || item.id || `project-${index}`;

  return (
    <ScrollView className="flex-1 bg-white">

      {/* Hero Banner */}
      <View className="bg-gray-900 px-6 py-16 items-start justify-center">
        <Text className="text-brand-soft text-xs font-semibold uppercase tracking-widest mb-3">
          OUR WORK
        </Text>
        <Text className="text-white font-poppins font-extrabold text-3xl md:text-5xl mb-4 leading-tight">
          The Work{'\n'}We&apos;re Proud Of
        </Text>
        <Text className="text-slate-300 font-inter text-sm md:text-base leading-6" style={{ maxWidth: 520 }}>
          Every project on this page started with a problem worth solving. Here is how we solved them.
        </Text>
      </View>

      {/* Grid */}
      <View className="p-5 bg-gray-50">

        {/* Loading */}
        {isLoading && (
          <FlatList
            key={`skeleton-${gridColumns}`}
            data={Array.from({ length: 6 })}
            numColumns={gridColumns}
            keyExtractor={(_, i) => `skeleton-${i}`}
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

        {/* Error */}
        {error && !isLoading && (
          <View className="items-center justify-center py-16">
            <MaterialIcons name="error-outline" size={48} color="#9ca3af" />
            <Text className="font-inter text-base text-gray-600 mt-4 text-center">
              Unable to load projects at this time.
            </Text>
          </View>
        )}

        {/* Empty */}
        {!isLoading && !error && projects.length === 0 && (
          <View className="items-center justify-center py-16">
            <MaterialIcons name="work-outline" size={48} color="#9ca3af" />
            <Text className="font-inter text-base text-gray-600 mt-4 text-center">
              No projects available at this time.
            </Text>
          </View>
        )}

        {/* Project Cards */}
        {!isLoading && projects.length > 0 && (
          <FlatList
            key={`projects-${gridColumns}`}
            data={projects}
            numColumns={gridColumns}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            scrollEnabled={false}
            columnWrapperStyle={gridColumns > 1 ? { justifyContent: 'space-between' } : undefined}
            contentContainerStyle={{ gap: 16, paddingBottom: 8 }}
          />
        )}
      </View>

      {/* CTA */}
      <View className="bg-gray-900 px-6 py-14 items-center">
        <Text className="text-brand-soft text-xs font-semibold uppercase tracking-widest mb-4 text-center">
          READY TO START YOUR STORY?
        </Text>
        <Text
          className="font-poppins font-extrabold text-2xl md:text-4xl text-white text-center mb-4 leading-snug"
          style={{ maxWidth: 520 }}
        >
          Let&apos;s Build Your Next Chapter
        </Text>
        <Text
          className="font-inter text-base text-slate-300 text-center mb-8 leading-6"
          style={{ maxWidth: 420 }}
        >
          Tell us what you&apos;re building. We&apos;ll design and deliver a solution that becomes the
          next project on this page.
        </Text>
        <View className="flex-row gap-4 flex-wrap justify-center">
          <TouchableOpacity
            onPress={() => router.push('/(public)/contact')}
            className="bg-brand-primary rounded-xl py-3 px-6 flex-row items-center gap-2"
            activeOpacity={0.85}
          >
            <Text className="text-white font-poppins font-semibold text-base">Start a Project</Text>
            <MaterialIcons name="arrow-forward" size={18} color="white" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push('/(public)/services')}
            className="border-2 border-slate-400 rounded-xl py-3 px-6"
            activeOpacity={0.85}
          >
            <Text className="text-slate-200 font-poppins font-semibold text-base">
              Our Services
            </Text>
          </TouchableOpacity>
        </View>
      </View>

    </ScrollView>
  );
}
