import React, { useState, useCallback } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Linking,
  Clipboard
} from "react-native";
import { 
  CheckCircle, 
  XCircle, 
  FileText, 
  User, 
  Phone, 
  Calendar,
  Copy
} from "lucide-react-native";
import { theme } from "./theme";
import Typography from "./components/Typography";
import { useFocusEffect } from '@react-navigation/native';
import api from './api';

export default function AdminFundRequestsScreen() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState(null); 

  const fetchPendingRequests = async () => {
    try {
      const response = await api.get('funds/admin/pending'); 
      setRequests(response.data.requests || []);
    } catch (error) {
      console.log("Failed to fetch pending requests:", error);
      Alert.alert("Error", "Could not load fund requests.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchPendingRequests();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchPendingRequests();
  };

  const copyToClipboard = (text, type) => {
    Clipboard.setString(text);
    Alert.alert("Copied!", `${type} has been copied to your clipboard.`);
  };

  const contactUser = (phone) => {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    Linking.openURL(`whatsapp://send?phone=+91${cleanPhone}&text=Hello, regarding your MegaPlay fund request...`)
      .catch(() => Alert.alert("Error", "Could not open WhatsApp"));
  };

  const handleAction = (requestId, amount, action) => {
    const isApprove = action === 'approve';
    
    Alert.alert(
      `Confirm ${isApprove ? 'Approval' : 'Rejection'}`,
      isApprove 
        ? `Are you sure you want to approve this request and credit ₹${amount} to the user?`
        : `Are you sure you want to REJECT this request?`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Yes, Confirm", 
          onPress: async () => {
            setProcessingId(requestId);
            try {
              await api.post(`funds/admin/${action}`, { request_id: requestId });
              Alert.alert("Success", `Request ${action}d successfully.`);
              setRequests(prev => prev.filter(req => req.id !== requestId));
            } catch (error) {
              console.log(`Failed to ${action} request:`, error);
              Alert.alert("Error", error.response?.data?.error || `Something went wrong while trying to ${action}.`);
            } finally {
              setProcessingId(null);
            }
          } 
        },
      ]
    );
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  // --- UPDATED COMPACT CARD UI ---
  const renderRequestCard = ({ item }) => {
    const isProcessing = processingId === item.id;

    return (
      <View style={styles.card}>
        {/* HEADER: User name and Date side-by-side */}
        <View style={styles.cardHeader}>
          <View style={styles.userBadge}>
            <User size={14} color={theme.colors.textMuted} style={{ marginRight: 6 }} />
            <Typography weight="700" style={styles.userName} numberOfLines={1}>
              {/* Fallback to prevent ghost text */}
              {item.full_name || "Unknown User"} 
            </Typography>
          </View>
          <View style={styles.dateBadge}>
            <Calendar size={12} color={theme.colors.textMuted} style={{ marginRight: 4 }} />
            <Typography style={styles.dateText}>{formatDate(item.created_at)}</Typography>
          </View>
        </View>

        {/* MID SECTION: Amount & UTR Box (Side by side instead of stacked) */}
        <View style={styles.metaRow}>
          <View>
            <Typography style={styles.label}>Requested Amount</Typography>
            <Typography weight="700" style={styles.amountText}>₹{item.amount}</Typography>
          </View>

          <TouchableOpacity 
            style={styles.utrContainer} 
            onPress={() => copyToClipboard(item.utr_number, "UTR Number")}
            activeOpacity={0.7}
          >
            <View style={styles.utrTextWrapper}>
              <Typography style={styles.utrLabel}>UTR / REF</Typography>
              <Typography weight="600" style={styles.utrValue} numberOfLines={1}>
                {item.utr_number}
              </Typography>
            </View>
            <Copy size={14} color={theme.colors.textMuted} style={{ marginLeft: 8 }} />
          </TouchableOpacity>
        </View>

        {/* FOOTER: Phone / WhatsApp and Buttons in one row */}
        <View style={styles.cardFooter}>
          <TouchableOpacity style={styles.phoneAction} onPress={() => contactUser(item.phone_number)}>
            <Phone size={14} color="#25D366" style={{ marginRight: 6 }} />
            <Typography style={styles.phoneText} numberOfLines={1}>
              +91 {item.phone_number} <Typography style={styles.waHint}>(WhatsApp)</Typography>
            </Typography>
          </TouchableOpacity>

          <View style={styles.actionButtonGroup}>
            <TouchableOpacity 
              style={[styles.btn, styles.btnReject, isProcessing && styles.btnDisabled]} 
              onPress={() => handleAction(item.id, item.amount, 'reject')}
              disabled={isProcessing || processingId !== null}
            >
              <XCircle size={14} color="#EF4444" style={{ marginRight: 4 }} />
              <Typography weight="600" style={styles.btnTextReject}>Reject</Typography>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.btn, styles.btnApprove, isProcessing && styles.btnDisabled]} 
              onPress={() => handleAction(item.id, item.amount, 'approve')}
              disabled={isProcessing || processingId !== null}
            >
              {isProcessing ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <CheckCircle size={14} color="#fff" style={{ marginRight: 4 }} />
                  <Typography weight="600" style={styles.btnTextApprove}>Approve</Typography>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Typography weight="700" style={styles.title}>
        Pending Fund Requests ({requests.length})
      </Typography>

      {loading ? (
        <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={requests}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderRequestCard}
          contentContainerStyle={{ paddingBottom: 40 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[theme.colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <CheckCircle color={theme.colors.successLight || '#d4edda'} size={64} />
              <Typography weight="600" style={styles.emptyText}>All Caught Up!</Typography>
              <Typography style={styles.emptySub}>There are no pending fund requests.</Typography>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: theme.spacing.m,
  },
  title: {
    fontSize: 20,
    color: theme.colors.textDark,
    marginBottom: theme.spacing.m,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.l,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
    paddingBottom: 8,
    marginBottom: 10,
  },
  userBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  userName: {
    fontSize: 14,
    color: theme.colors.textDark,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 11,
    color: theme.colors.textMuted,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  label: {
    fontSize: 11,
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  amountText: {
    fontSize: 20,
    color: theme.colors.success || '#28a745',
    marginTop: 2,
  },
  utrContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    maxWidth: '55%',
  },
  utrTextWrapper: {
    flexShrink: 1,
  },
  utrLabel: {
    fontSize: 9,
    color: theme.colors.textMuted,
    fontWeight: '600',
  },
  utrValue: {
    fontSize: 13,
    color: theme.colors.textDark,
    marginTop: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  phoneAction: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 0.45,
  },
  phoneText: {
    fontSize: 12,
    color: theme.colors.textDark,
  },
  waHint: {
    fontSize: 10,
    color: theme.colors.textMuted,
  },
  actionButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flex: 0.55,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginLeft: 8,
    minWidth: 75,
  },
  btnReject: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  btnApprove: {
    backgroundColor: theme.colors.success || '#28a745',
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnTextReject: {
    fontSize: 12,
    color: '#EF4444', 
  },
  btnTextApprove: {
    fontSize: 12,
    color: '#fff',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 80,
  },
  emptyText: {
    fontSize: 20,
    color: theme.colors.textDark,
    marginTop: theme.spacing.m,
  },
  emptySub: {
    fontSize: 14,
    color: theme.colors.textMuted,
    marginTop: 4,
  }
});