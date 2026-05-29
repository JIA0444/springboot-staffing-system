package com.attendance.service;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.attendance.entity.Announcement;
import com.attendance.mapper.AnnouncementMapper;
import org.springframework.stereotype.Service;

@Service
public class AnnouncementService extends ServiceImpl<AnnouncementMapper, Announcement> {
}
