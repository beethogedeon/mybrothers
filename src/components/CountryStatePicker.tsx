import { useState, useEffect, useMemo } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import {
  Text,
  TextInput,
  Portal,
  Modal,
  Surface,
  useTheme,
  Searchbar,
  Divider,
  IconButton,
} from 'react-native-paper';
import { Country, State, ICountry, IState } from 'country-state-city';

interface CountryStatePickerProps {
  selectedCountry: string;
  selectedCountryCode: string;
  selectedState: string;
  selectedStateCode: string;
  onCountryChange: (country: ICountry) => void;
  onStateChange: (state: IState | null) => void;
  error?: boolean;
}

export default function CountryStatePicker({
  selectedCountry,
  selectedCountryCode,
  selectedState,
  selectedStateCode,
  onCountryChange,
  onStateChange,
  error,
}: CountryStatePickerProps) {
  const theme = useTheme();
  const [countryModalVisible, setCountryModalVisible] = useState(false);
  const [stateModalVisible, setStateModalVisible] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [stateSearch, setStateSearch] = useState('');

  const countries = useMemo(() => Country.getAllCountries(), []);

  const states = useMemo(() => {
    if (!selectedCountryCode) return [];
    return State.getStatesOfCountry(selectedCountryCode);
  }, [selectedCountryCode]);

  const filteredCountries = useMemo(() => {
    if (!countrySearch) return countries;
    const search = countrySearch.toLowerCase();
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(search) ||
        c.isoCode.toLowerCase().includes(search)
    );
  }, [countries, countrySearch]);

  const filteredStates = useMemo(() => {
    if (!stateSearch) return states;
    const search = stateSearch.toLowerCase();
    return states.filter(
      (s) =>
        s.name.toLowerCase().includes(search) ||
        s.isoCode.toLowerCase().includes(search)
    );
  }, [states, stateSearch]);

  const handleCountrySelect = (country: ICountry) => {
    onCountryChange(country);
    onStateChange(null); // Reset state when country changes
    setCountryModalVisible(false);
    setCountrySearch('');
  };

  const handleStateSelect = (state: IState) => {
    onStateChange(state);
    setStateModalVisible(false);
    setStateSearch('');
  };

  const renderCountryItem = ({ item }: { item: ICountry }) => (
    <TouchableOpacity
      onPress={() => handleCountrySelect(item)}
      style={styles.listItem}
    >
      <Text style={styles.flag}>{item.flag}</Text>
      <View style={styles.itemContent}>
        <Text variant="bodyLarge">{item.name}</Text>
        <Text variant="bodySmall" style={{ color: theme.colors.outline }}>
          {item.isoCode}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderStateItem = ({ item }: { item: IState }) => (
    <TouchableOpacity
      onPress={() => handleStateSelect(item)}
      style={styles.listItem}
    >
      <View style={styles.itemContent}>
        <Text variant="bodyLarge">{item.name}</Text>
        <Text variant="bodySmall" style={{ color: theme.colors.outline }}>
          {item.isoCode}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Country Selector */}
      <TouchableOpacity onPress={() => setCountryModalVisible(true)}>
        <TextInput
          label="Pays *"
          mode="outlined"
          value={selectedCountry}
          editable={false}
          error={error}
          style={styles.input}
          right={<TextInput.Icon icon="chevron-down" />}
        />
      </TouchableOpacity>

      {/* State/Region Selector */}
      {states.length > 0 && (
        <TouchableOpacity onPress={() => setStateModalVisible(true)}>
          <TextInput
            label="Région / Département"
            mode="outlined"
            value={selectedState}
            editable={false}
            style={styles.input}
            right={<TextInput.Icon icon="chevron-down" />}
          />
        </TouchableOpacity>
      )}

      {/* Country Modal */}
      <Portal>
        <Modal
          visible={countryModalVisible}
          onDismiss={() => {
            setCountryModalVisible(false);
            setCountrySearch('');
          }}
          contentContainerStyle={[
            styles.modalContent,
            { backgroundColor: theme.colors.surface },
          ]}
        >
          <View style={styles.modalHeader}>
            <Text variant="titleLarge">Sélectionner un pays</Text>
            <IconButton
              icon="close"
              onPress={() => {
                setCountryModalVisible(false);
                setCountrySearch('');
              }}
            />
          </View>
          <Searchbar
            placeholder="Rechercher un pays..."
            onChangeText={setCountrySearch}
            value={countrySearch}
            style={styles.searchbar}
          />
          <FlatList
            data={filteredCountries}
            keyExtractor={(item) => item.isoCode}
            renderItem={renderCountryItem}
            ItemSeparatorComponent={() => <Divider />}
            style={styles.list}
            keyboardShouldPersistTaps="handled"
          />
        </Modal>
      </Portal>

      {/* State Modal */}
      <Portal>
        <Modal
          visible={stateModalVisible}
          onDismiss={() => {
            setStateModalVisible(false);
            setStateSearch('');
          }}
          contentContainerStyle={[
            styles.modalContent,
            { backgroundColor: theme.colors.surface },
          ]}
        >
          <View style={styles.modalHeader}>
            <Text variant="titleLarge">Sélectionner une région</Text>
            <IconButton
              icon="close"
              onPress={() => {
                setStateModalVisible(false);
                setStateSearch('');
              }}
            />
          </View>
          <Searchbar
            placeholder="Rechercher une région..."
            onChangeText={setStateSearch}
            value={stateSearch}
            style={styles.searchbar}
          />
          <FlatList
            data={filteredStates}
            keyExtractor={(item) => item.isoCode}
            renderItem={renderStateItem}
            ItemSeparatorComponent={() => <Divider />}
            style={styles.list}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={styles.emptyList}>
                <Text style={{ color: theme.colors.outline }}>
                  Aucune région disponible
                </Text>
              </View>
            }
          />
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  input: {
    marginBottom: 0,
  },
  modalContent: {
    margin: 20,
    borderRadius: 12,
    maxHeight: '80%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 4,
    paddingTop: 8,
  },
  searchbar: {
    margin: 16,
    marginTop: 8,
  },
  list: {
    maxHeight: 400,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 12,
  },
  flag: {
    fontSize: 24,
  },
  itemContent: {
    flex: 1,
  },
  emptyList: {
    padding: 24,
    alignItems: 'center',
  },
});
