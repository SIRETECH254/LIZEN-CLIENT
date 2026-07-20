import React, { useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { Alert } from '@/components/ui/Alert';
import { Loading } from '@/components/ui/Loading';
import StatusBadge from '@/components/ui/StatusBadge';
import { ThemedView } from '@/components/themed-view';
import { formatCurrency, formatDate } from '@/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useGetProfile } from '@/tanstack/useUsers';
import { useGetClientQuotations } from '@/tanstack/useQuotations';

export default function QuotationsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { data: profileData } = useGetProfile();

  // Get clientId from profile or user
  const clientId = useMemo(() => {
    const profile = profileData?.data?.user;
    return profile?._id || profile?.id || user?._id || user?.id || null;
  }, [profileData, user]);

  const {
    data,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useGetClientQuotations(clientId || '');

  const quotations = useMemo(() => {
    return data?.data?.quotations || data?.quotations || data?.data || data || [];
  }, [data]);

  const errorMessage =
    (error as any)?.response?.data?.message ??
    (error as Error)?.message ??
    'Failed to load quotations';

  const handleQuotationPress = (quotationId: string) => {
    router.push(`/(authenticated)/quotations/${quotationId}`);
  };

  // Quotation Skeleton Component
  const QuotationSkeleton = () => (
    <View className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <View className="gap-4">
        {/* Header */}
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <View className="h-6 bg-gray-200 rounded mb-2 w-3/4 dark:bg-gray-700" />
            <View className="h-4 bg-gray-200 rounded w-2/3 dark:bg-gray-700" />
          </View>
          <View className="w-6 h-6 bg-gray-200 rounded dark:bg-gray-700" />
        </View>

        {/* Status Badge */}
        <View className="flex-row items-center gap-2">
          <View className="h-6 bg-gray-200 rounded-full w-24 dark:bg-gray-700" />
        </View>

        {/* Amount */}
        <View className="flex-row items-center justify-between">
          <View className="h-4 bg-gray-200 rounded w-20 dark:bg-gray-700" />
          <View className="h-5 bg-gray-200 rounded w-24 dark:bg-gray-700" />
        </View>

        {/* Dates */}
        <View className="flex-row items-center gap-4">
          <View className="h-3 bg-gray-200 rounded w-32 dark:bg-gray-700" />
          <View className="h-3 bg-gray-200 rounded w-28 dark:bg-gray-700" />
        </View>
      </View>
    </View>
  );

  return (
    <ThemedView className="flex-1 bg-slate-50 dark:bg-gray-950">
      <ScrollView
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
        }>
        <View className="px-6 py-8 gap-6">
          <View className="mb-4">
            <Text className="font-poppins text-3xl font-bold text-gray-900 dark:text-gray-100">
              My Quotations
            </Text>
            <Text className="font-inter text-base text-gray-600 dark:text-gray-400 mt-2">
              View and manage your quotations
            </Text>
          </View>

          {error && !isLoading ? (
            <Alert variant="error" message={errorMessage} className="w-full" />
          ) : null}

          {isLoading && !quotations.length && (
            <View className="gap-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <QuotationSkeleton key={`skeleton-${index}`} />
              ))}
            </View>
          )}

          {!isLoading && quotations.length === 0 && (
            <View className="items-center justify-center py-12">
              <MaterialIcons name="description" size={64} color="#9ca3af" />
              <Text className="font-inter text-lg font-semibold text-gray-700 dark:text-gray-300 mt-4">
                No quotations found
              </Text>
              <Text className="font-inter text-sm text-gray-500 dark:text-gray-400 mt-2 text-center">
                You don't have any quotations yet.
              </Text>
            </View>
          )}

          {!isLoading && quotations.length > 0 && (
            <View className="gap-4">
              {quotations.map((quotation: any) => {
                const quotationId = quotation._id || quotation.id;
                const status = quotation.status || 'draft';
                const total = quotation.total || quotation.amount || 0;
                const project = quotation.project || {};
                const projectName = project.title || project.name || 'No Project';

                return (
                  <Pressable
                    key={quotationId}
                    onPress={() => handleQuotationPress(quotationId)}
                    className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                    <View className="gap-4">
                      {/* Header */}
                      <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                          <Text className="font-poppins text-lg font-semibold text-gray-900 dark:text-gray-100">
                            {quotation.quotationNumber || `Quotation #${quotationId?.slice(-6) || 'N/A'}`}
                          </Text>
                          {projectName !== 'No Project' ? (
                            <Text className="font-inter text-base text-gray-700 dark:text-gray-300 mt-1">
                              {projectName}
                            </Text>
                          ) : null}
                        </View>
                        <MaterialIcons name="chevron-right" size={24} color="#9ca3af" />
                      </View>

                      {/* Status Badge */}
                      <View className="flex-row items-center gap-2 flex-wrap">
                        {status ? (
                          <StatusBadge status={status} type="quotation-status" />
                        ) : null}
                      </View>

                      {/* Amount */}
                      <View className="flex-row items-center justify-between">
                        <Text className="font-inter text-sm text-gray-600 dark:text-gray-400">
                          Total Amount
                        </Text>
                        <Text className="font-inter text-lg font-semibold text-gray-900 dark:text-gray-100">
                          {formatCurrency(total, 'KES')}
                        </Text>
                      </View>

                      {/* Dates */}
                      <View className="flex-row items-center gap-4 flex-wrap">
                        {quotation.validUntil ? (
                          <View className="flex-row items-center gap-2">
                            <MaterialIcons name="event" size={16} color="#6b7280" />
                            <Text className="font-inter text-xs text-gray-600 dark:text-gray-400">
                              Valid until: {formatDate(quotation.validUntil)}
                            </Text>
                          </View>
                        ) : null}
                        {quotation.createdAt ? (
                          <View className="flex-row items-center gap-2">
                            <MaterialIcons name="schedule" size={16} color="#6b7280" />
                            <Text className="font-inter text-xs text-gray-500 dark:text-gray-500">
                              Created {formatDate(quotation.createdAt)}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </ThemedView>
  );
}
