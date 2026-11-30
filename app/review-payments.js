import { Stack } from 'expo-router';
import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Colors from '../constants/colors';
import { useCaptureSession } from '../contexts/UpiCaptureContext';
import { REVIEW_CATEGORIES } from '../utils/smsParser';
import { reviewPendingBudget } from '../utils/sync';

export default function ReviewPaymentsScreen() {
    const { user, capture } = useCaptureSession();
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState('');

    async function review(item, edit) {
        if (!user || busy) return;
        Keyboard.dismiss();
        setBusy(item._id);
        setError('');
        try {
            await reviewPendingBudget(user, item, edit);
            capture.setItems(items => items.filter(row => row._id !== item._id));
        } catch {
            setError('Could not save your review. Try again when connected.');
        } finally {
            setBusy(null);
        }
    }

    return (
        <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.screen}>
            <Stack.Screen options={{ title: 'Needs Verification' }} />
            <KeyboardAvoidingView style={styles.screen} behavior="padding">
                <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
                    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
                    {!!user && !capture.items.length && <Text style={styles.hint}>You are all caught up.</Text>}
                    {capture.items.map(item => <PendingRow key={item._id} item={item} onReview={review} busy={!!busy} />)}
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

function PendingRow({ item, onReview, busy }) {
    const [title, setTitle] = useState(item.title);
    const [category, setCategory] = useState(REVIEW_CATEGORIES.includes(item.category) ? item.category : 'Other');
    const income = item.type === 'income';
    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <Text style={styles.heading}>₹{Number(item.amount).toLocaleString('en-IN')}</Text>
                <Text style={[styles.badge, { color: income ? Colors.green : Colors.warning }]}>{income ? 'Credit' : 'Debit'}</Text>
            </View>
            <Text style={styles.label}>Merchant name</Text>
            <TextInput accessibilityLabel="Merchant name" value={title} onChangeText={setTitle} maxLength={80}
                returnKeyType="done" style={styles.input} />
            <View style={styles.chips}>
                {REVIEW_CATEGORIES.map(option => (
                    <TouchableOpacity key={option} accessibilityRole="button" accessibilityState={{ selected: option === category }}
                        onPress={() => setCategory(option)} style={[styles.chip, option === category && styles.selected]}>
                        <Text style={styles.action}>{option}</Text>
                    </TouchableOpacity>
                ))}
            </View>
            <View style={styles.actions}>
                <TouchableOpacity accessibilityRole="button" disabled={busy || !title.trim()} style={styles.button}
                    onPress={() => onReview(item, { title: title.trim(), category })}>
                    <Text style={styles.action}>✓ Verify &amp; Add</Text>
                </TouchableOpacity>
                <TouchableOpacity accessibilityRole="button" disabled={busy} style={styles.button} onPress={() => onReview(item, null)}>
                    <Text style={styles.error}>✕ Ignore</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: Colors.dark },
    content: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 24 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 12 },
    heading: { color: Colors.accent, fontSize: 18, fontWeight: '700', flexShrink: 1 },
    hint: { color: Colors.secondary, marginBottom: 12, lineHeight: 20 },
    card: { padding: 14, marginBottom: 12, backgroundColor: Colors.cardElevated, borderRadius: 14, borderWidth: 1, borderColor: Colors.border },
    label: { color: Colors.secondary, fontSize: 13, marginBottom: 6 },
    input: { color: Colors.accent, borderColor: Colors.borderLight, borderWidth: 1, borderRadius: 8, padding: 12, marginBottom: 12 },
    action: { color: Colors.secondary, paddingVertical: 6, fontWeight: '700' },
    actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
    button: { minHeight: 44, justifyContent: 'center' },
    badge: { backgroundColor: Colors.dark, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
    error: { color: Colors.red, paddingVertical: 6 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
    chip: { borderWidth: 1, borderColor: Colors.borderLight, borderRadius: 12, paddingHorizontal: 8 },
    selected: { borderColor: Colors.primary, backgroundColor: Colors.dark },
});

